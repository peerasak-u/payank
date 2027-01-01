import json,pathlib,math,sys,time,hashlib
import numpy as np
P=pathlib.Path('.');cfg=json.load(open('preregister.json'));e=json.load(open('extraction-aggregate.json'));C=cfg['width'];H=cfg['expansion'];V=cfg['vocab'];dils=cfg['dilations']
# read only fold-assigned own train runs, retained position indices.
buckets={};seen=np.zeros(cfg['oldPrefix'],np.uint8);rowFold={}
for l in open('teacher-runs-private.jsonl'):
 r=json.loads(l);f=r['fold'];row=r['row'];assert rowFold.setdefault(row,f)==f
 for i in r['pos']:
  if i>=0:assert seen[i]==0;seen[i]=1
 L=int(math.ceil(len(r['x'])/16)*16);buckets.setdefault((f,L),[]).append(r)
assert int(seen.sum())==e['stable'];M=np.memmap('../payank-t170-social-budget/new-private.u32',dtype='<u4',mode='r').reshape(-1,43)
labels=np.asarray(M[:,0],np.float32);folds=np.fromfile('../payank-t184-crossfit-distill/folds-private.u8',dtype=np.uint8)
batchdata=[]
for (f,L),rr in buckets.items():
 X=np.zeros((len(rr),L),np.int16);Y=np.full((len(rr),L),-1,np.float32);I=np.full((len(rr),L),-1,np.int32)
 for j,r in enumerate(rr):
  n=len(r['x']);X[j,:n]=r['x'];Y[j,:n]=r['y'];I[j,:n]=r['pos'];ix=I[j,:n]>=0
  assert np.all(folds[I[j,:n][ix]]==f) and np.array_equal(labels[I[j,:n][ix]],Y[j,:n][ix])
 batchdata.append((f,X,Y,I))
del buckets
def params(seed):
 g=np.random.default_rng(seed);p={'E':g.normal(0,.20,(V,C)).astype('f4')}
 for l in range(len(dils)):
  p[f'D{l}']=g.normal(0,.30,(3,C)).astype('f4')
  p[f'A{l}']=g.normal(0,np.sqrt(2/C),(C,H)).astype('f4')
  p[f'B{l}']=g.normal(0,.4/np.sqrt(H),(H,C)).astype('f4')
  p[f'a{l}']=np.zeros(H,'f4');p[f'b{l}']=np.zeros(C,'f4')
 p['w']=g.normal(0,.05,C).astype('f4');p['b']=np.zeros(1,'f4');return p
def shift(a,k):
 z=np.zeros_like(a)
 if k>0:z[:,k:]=a[:,:-k]
 elif k<0:z[:,:k]=a[:,-k:]
 else:return a
 return z
def forward(p,x):
 valid=(x>0)[...,None];a=p['E'][x]*valid;cache=[]
 for l,d in enumerate(dils):
  dw=p[f'D{l}'];ss=[shift(a,k)for k in(-d,0,d)]
  h=sum(s*dw[j]for j,s in enumerate(ss))
  u=h@p[f'A{l}']+p[f'a{l}'];v=np.maximum(u,0)*valid
  z=a+v@p[f'B{l}']+p[f'b{l}'];n=np.maximum(z,0)*valid
  cache.append((ss,h,u,v,z,d));a=n
 logits=a@p['w']+p['b'][0]
 return logits,(a,cache,valid)
def loss_grad(p,x,y):
 logits,(a,cache,valid)=forward(p,x);mask=y>=0;n=int(mask.sum())
 if not n:return 0.,None,0,0
 truth=np.maximum(y,0);loss=float((np.logaddexp(0,logits)-truth*logits)[mask].sum()/n)
 g=(1/(1+np.exp(-np.clip(logits,-40,40)))-truth)*mask/n
 grads={'w':np.sum(a*g[...,None],axis=(0,1)),'b':np.array([g.sum()],dtype='f4')}
 da=g[...,None]*p['w']
 for l in reversed(range(len(dils))):
  ss,h,u,v,z,d=cache[l];dz=da*(z>0)*valid
  grads[f'b{l}']=dz.sum((0,1));grads[f'B{l}']=v.reshape(-1,H).T@dz.reshape(-1,C)
  du=(dz@p[f'B{l}'].T)*(u>0)*valid
  grads[f'a{l}']=du.sum((0,1));grads[f'A{l}']=h.reshape(-1,C).T@du.reshape(-1,H)
  dh=du@p[f'A{l}'].T
  grads[f'D{l}']=np.stack([(dh*s).sum((0,1))for s in ss]);da=dz+sum(shift(dh*p[f'D{l}'][j],-k)for j,k in enumerate((-d,0,d)))
 gradE=np.zeros_like(p['E']);np.add.at(gradE,x,da*valid);grads['E']=gradE
 return loss,grads,n,int(((logits>0)==(truth>0))[mask].sum())
# deterministic numerical gradient test on toy sequences before training.
p=params(111);x=np.array([[1,2,3,4,5,6,0,0],[2,3,4,5,6,7,8,0]],np.int16);y=np.array([[-1,0,1,0,1,0,-1,-1],[-1,1,0,1,0,1,0,-1]],np.float32)
loss,g,*_=loss_grad(p,x,y);rng=np.random.default_rng(44);worst=0.
for k,v in p.items():
 for t in range(3):
  ix=tuple(rng.integers(n)for n in v.shape);orig=v[ix];eps=.001;v[ix]=orig+eps;a=loss_grad(p,x,y)[0];v[ix]=orig-eps;c=loss_grad(p,x,y)[0];v[ix]=orig;worst=max(worst,abs((a-c)/(2*eps)-g[k][ix]))
assert worst<.002,worst
nparams=sum(v.size for v in p.values());print('gradient',float(worst),'params',nparams,flush=True)
def run_batches(fold,seed,ep,train=True):
 rng=np.random.default_rng(seed+ep*100003);jobs=[]
 for j,(f,X,Y,I)in enumerate(batchdata):
  if (f!=fold)!=train:continue
  ix=rng.permutation(len(X)) if train else np.arange(len(X))
  for k in range(0,len(X),cfg['batchRuns']):jobs.append((j,ix[k:k+cfg['batchRuns']]))
 if train:rng.shuffle(jobs)
 for j,ix in jobs:
  f,X,Y,I=batchdata[j];assert (f!=fold)==train;yield X[ix],Y[ix],I[ix]
def metric(z,y):
 p=1/(1+np.exp(-np.clip(z,-40,40)));pred=z>0;truth=y>0;tp=int((pred&truth).sum());pc=int(pred.sum());gc=int(truth.sum())
 return {'n':len(y),'agreement':float((pred==truth).mean()),'boundaryF1':2*tp/max(1,pc+gc),'precision':tp/max(1,pc),'recall':tp/max(1,gc),'bce':float((np.logaddexp(0,z)-y*z).mean()),'brier':float(((p-y)**2).mean()),'pMean':float(p.mean()),'targetMean':float(y.mean())}
Z=np.full(cfg['oldPrefix'],np.nan,np.float32);out={'params':int(nparams),'gradientMaxError':float(worst),'folds':[]}
for fold in range(3):
 seed=cfg['seedBase']+fold;p=params(seed);m={k:np.zeros_like(v)for k,v in p.items()};v={k:np.zeros_like(v)for k,v in p.items()};step=0;record=[]
 for ep in range(cfg['epochs']):
  st=time.time();n=good=0;ls=0.
  for X,Y,I in run_batches(fold,seed,ep,True):
   assert not np.any(folds[I[I>=0]]==fold)
   loss,g,size,c=loss_grad(p,X,Y)
   if g is None:continue
   step+=1
   for k in p:
    grad=g[k];m[k]=.9*m[k]+.1*grad;v[k]=.999*v[k]+.001*grad**2
    p[k]-=cfg['lr']*(m[k]/(1-.9**step))/(np.sqrt(v[k]/(1-.999**step))+1e-8)
   ls+=loss*size;n+=size;good+=c
  assert n==e['stable']-e['counts'][fold]
  report={'epoch':ep+1,'positions':n,'accuracyOnline':good/n,'loss':ls/n,'seconds':time.time()-st};record.append(report);print(fold,report,flush=True)
 # freeze teacher before scoring its OOF train group; one final epoch only.
 model=P/f'fold{fold}-teacher-private.npz';np.savez(model,**p)
 oofN=0
 for X,Y,I in run_batches(fold,seed,0,False):
  z,_=forward(p,X);ix=I>=0;ids=I[ix];assert np.all(folds[ids]==fold) and np.isnan(Z[ids]).all();Z[ids]=z[ix];oofN+=len(ids)
 assert oofN==e['counts'][fold]
 ids=np.flatnonzero((folds==fold)&(seen>0));q=metric(Z[ids],labels[ids]);r={'fold':fold,'seed':seed,'trainPositions':e['stable']-e['counts'][fold],'scorePositions':oofN,'epochs':record,'steps':step,'oof':q,'teacherSHA256':hashlib.sha256(model.read_bytes()).hexdigest(),'teacherBytes':model.stat().st_size};out['folds'].append(r);print('OOF',fold,q,flush=True)
 (P/'partial-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');Z.tofile('partial-oof-logits-private.f32')
assert np.array_equal(np.isfinite(Z),seen>0)
ix=np.flatnonzero(seen);q=metric(Z[ix],labels[ix]);out['contextualOOF']=q
# Compare historical sparse OOF on exact same EGC-supervised positions, no other data.
oldMix=np.fromfile('../payank-t184-crossfit-distill/crossfit-targets-private.f32',np.float32)
pold=np.clip((oldMix[ix]-.8*labels[ix])/.2,1e-7,1-1e-7);zold=2*np.log(pold/(1-pold));out['sparseOOFSamePositions']=metric(zold,labels[ix])
prob=np.full(cfg['totalPositions'],np.nan,np.float32);prob[ix]=(1/(1+np.exp(-np.clip(Z[ix]/cfg['temperature'],-40,40)))).astype('f4');mixed=labels.copy();mixed[ix]=(1-cfg['softWeight'])*labels[ix]+cfg['softWeight']*prob[ix]
excluded=np.ones(len(labels),bool);excluded[ix]=False;assert np.array_equal(mixed[excluded],labels[excluded]);assert np.array_equal(mixed[cfg['oldPrefix']:],labels[cfg['oldPrefix']:]);assert np.isfinite(mixed).all()
prob.tofile('oof-probs-private.f32');mixed.tofile('crossfit-targets-private.f32');out['targets']={'totalPositions':len(labels),'softPositions':len(ix),'hardOldNonEGC':cfg['oldPrefix']-len(ix),'hardSocial':len(labels)-cfg['oldPrefix'],'temperature':cfg['temperature'],'softWeight':cfg['softWeight'],'probabilitySHA256':hashlib.sha256(prob.tobytes()).hexdigest(),'mixedTargetSHA256':hashlib.sha256(mixed.tobytes()).hexdigest()};(P/'result-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print('DONE',out['contextualOOF'],out['sparseOOFSamePositions'],out['targets'],flush=True)
