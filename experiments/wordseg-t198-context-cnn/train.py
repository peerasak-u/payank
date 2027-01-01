import json,pathlib,math,sys,time,hashlib
import numpy as np
P=pathlib.Path('.');cfg=json.load(open('preregister.json'));e=json.load(open('extraction-aggregate.json'));C=cfg['width'];V=cfg['vocab'];gate=e['gate'];dils=cfg['dilations'];max_res=cfg['maxResidual']
runs=[json.loads(l) for l in open('train-runs-private.jsonl')];assert sum(sum(y>=0 for y in r['y']) for r in runs)==e['stable']
# Bucketed padded runs. Padding itself never contributes at any hidden layer.
buckets={}
for r in runs:
 n=len(r['x']);L=int(math.ceil(n/16)*16)
 buckets.setdefault(L,[]).append(r)
batchdata=[]
for L,rr in buckets.items():
 X=np.zeros((len(rr),L),np.int16);Y=np.full((len(rr),L),-1,np.float32);B=np.zeros((len(rr),L),np.float32)
 for i,r in enumerate(rr):
  n=len(r['x']);X[i,:n]=r['x'];Y[i,:n]=r['y'];B[i,:n]=r['b']
 batchdata.append((X,Y,B))
def params(seed):
 g=np.random.default_rng(seed);p={'E':g.normal(0,.20,(V,C)).astype('f4')}
 for l in range(3):
  p[f'D{l}']=g.normal(0,.25,(3,C)).astype('f4')
  p[f'P{l}']=g.normal(0,.18,(C,C)).astype('f4');p[f'b{l}']=np.zeros(C,'f4')
 p['w']=np.zeros(C,'f4');p['b']=np.zeros(1,'f4');return p
def shift(a,k):
 z=np.zeros_like(a)
 if k>0:z[:,k:]=a[:,:-k]
 elif k<0:z[:,:k]=a[:,-k:]
 else:return a
 return z
def forward(p,x):
 valid=(x>0)[...,None];a=p['E'][x]*valid;cache=[]
 for l,d in enumerate(dils):
  dw=p[f'D{l}'];pw=p[f'P{l}'];ss=[shift(a,k) for k in (-d,0,d)]
  h=sum(s*dw[j] for j,s in enumerate(ss));u=a+h@pw+p[f'b{l}'];n=np.maximum(u,0)*valid
  cache.append((a,ss,h,u,d));a=n
 raw=a@p['w']+p['b'][0];v=np.tanh(raw);return max_res*v,(a,v,cache,valid)
def loss_grad(p,x,y,b,gated):
 delta,(a,v,cache,valid)=forward(p,x);mask=(y>=0)&((np.abs(b)<=gate) if gated else True);n=int(mask.sum())
 if not n:return 0.,None,0,0,0
 z=b+delta;truth=np.maximum(y,0)
 loss=float((np.logaddexp(0,z)-truth*z)[mask].sum()/n)
 err=(1/(1+np.exp(-np.clip(z,-40,40)))-truth)*mask/n
 g=err*max_res*(1-v*v)
 grads={'w':np.sum(a*g[...,None],axis=(0,1)),'b':np.array([g.sum()],dtype='f4')}
 da=g[...,None]*p['w']
 for l in reversed(range(3)):
  a,ss,h,u,d=cache[l];du=da*(u>0)*valid
  grads[f'b{l}']=du.sum((0,1));grads[f'P{l}']=h.reshape(-1,C).T@du.reshape(-1,C)
  dh=du@p[f'P{l}'].T
  grads[f'D{l}']=np.stack([(dh*s).sum((0,1))for s in ss])
  da=du+sum(shift(dh*p[f'D{l}'][j],-k)for j,k in enumerate((-d,0,d)))
 gradE=np.zeros_like(p['E']);np.add.at(gradE,x,da*valid);grads['E']=gradE
 return loss,grads,n,int(((z>0)==(truth>0))[mask].sum()),int(((z>0)!=(b>0))[mask].sum())
# Numerical gradient verification away from ReLU kinks using nonzero head, before training.
p=params(111);p['w'][:]=np.linspace(-.15,.15,C);x=np.array([[1,2,3,4,5,6,0,0],[2,3,4,5,6,7,8,0]],np.int16);y=np.array([[-1,0,1,0,1,0,-1,-1],[-1,1,0,1,0,1,0,-1]],np.float32);b=np.zeros_like(y)
loss,g,*_=loss_grad(p,x,y,b,False);rng=np.random.default_rng(44);worst=0.
for k,v in p.items():
 for t in range(3):
  ix=tuple(rng.integers(n)for n in v.shape);orig=v[ix];eps=.001;v[ix]=orig+eps;a=loss_grad(p,x,y,b,False)[0];v[ix]=orig-eps;c=loss_grad(p,x,y,b,False)[0];v[ix]=orig;worst=max(worst,abs((a-c)/(2*eps)-g[k][ix]))
assert worst<.002,worst
print('gradient',worst,flush=True)
def quantize(p):
 o={};parts=[];off=0
 for k,v in p.items():
  sc=float(max(float(np.max(np.abs(v)))/127,1e-8));a=np.rint(v/sc).clip(-127,127).astype(np.int8);parts.append(a.tobytes());o[k]={'shape':list(v.shape),'scale':sc,'offset':off,'count':a.size};off+=a.size
 return o,b''.join(parts)
def run_batches(seed,ep):
 rng=np.random.default_rng(seed+ep*100003);jobs=[]
 for i,(X,Y,B) in enumerate(batchdata):
  ix=rng.permutation(len(X))
  for k in range(0,len(X),cfg['batchRuns']):jobs.append((i,ix[k:k+cfg['batchRuns']]))
 rng.shuffle(jobs)
 for i,ix in jobs:
  X,Y,B=batchdata[i];yield X[ix],Y[ix],B[ix]
def metrics(p,gated):
 n=correct=flips=base_correct=0;loss=0.
 for X,Y,B in batchdata:
  for i in range(0,len(X),64):
   x,y,b=X[i:i+64],Y[i:i+64],B[i:i+64];mask=y>=0;delta,_=forward(p,x);z=b+delta*((abs(b)<=gate) if gated else 1)
   n+=int(mask.sum());correct+=int(((z>0)==(y>0))[mask].sum());base_correct+=int(((b>0)==(y>0))[mask].sum());flips+=int(((z>0)!=(b>0))[mask].sum());loss+=float((np.logaddexp(0,z)-np.maximum(y,0)*z)[mask].sum())
 return {'n':n,'accuracy':correct/n,'baseAccuracy':base_correct/n,'flips':flips,'bce':loss/n}
allout={}
for seed in cfg['seeds']:
 for mode in ('ungated','gated'):
  p=params(seed);m={k:np.zeros_like(v)for k,v in p.items()};v={k:np.zeros_like(v)for k,v in p.items()};step=0;record=[]
  for ep in range(cfg['epochs']):
   st=time.time();n=good=flip=0;ls=0.
   for X,Y,B in run_batches(seed,ep):
    loss,g,size,c,f=loss_grad(p,X,Y,B,mode=='gated')
    if g is None:continue
    step+=1
    for k in p:
     grad=g[k];m[k]=.9*m[k]+.1*grad;v[k]=.999*v[k]+.001*grad**2
     p[k]-=cfg['lr']*(m[k]/(1-.9**step))/(np.sqrt(v[k]/(1-.999**step))+1e-8)
    ls+=loss*size;n+=size;good+=c;flip+=f
   report={'epoch':ep+1,'positions':n,'accuracyOnline':good/n,'flipsOnline':flip,'loss':ls/n,'seconds':time.time()-st};record.append(report);print(mode,seed,report,flush=True)
  q,blob=quantize(p);id=mode+str(seed);(P/f'{id}.bin').write_bytes(blob)
  qc={'width':C,'vocab':V,'dilations':dils,'gate':gate if mode=='gated' else None,'maxResidual':max_res,'weights':q};(P/f'{id}.json').write_text(json.dumps(qc,separators=(',',':'))+'\n')
  dq={k:(np.frombuffer(blob,dtype=np.int8,count=o['count'],offset=o['offset']).astype('f4')*o['scale']).reshape(o['shape'])for k,o in q.items()}
  allout[id]={'gradientMaxError':worst,'epochs':record,'floatTrain':metrics(p,mode=='gated'),'int8Train':metrics(dq,mode=='gated'),'weightBytes':len(blob),'optimizerSteps':step};print(id,allout[id]['int8Train'],flush=True)
  (P/'train-aggregate.json').write_text(json.dumps(allout,indent=2,default=float)+'\n')
