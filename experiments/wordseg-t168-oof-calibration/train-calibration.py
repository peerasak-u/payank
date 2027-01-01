import numpy as np,json,pathlib,hashlib
P=pathlib.Path.cwd();p=json.load(open('preregister.json'));groups=p['groups'];assert sorted(sum(groups,[]))==list(range(31))
M=np.memmap('../payank-t122-active-distill/trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);fold=np.fromfile('folds-private.u8',dtype=np.uint8);N=len(M)
X=np.zeros((N,7),np.float64);Z=np.zeros(N);Y=np.asarray(M[:,0],np.float64)
epoch=[]
for k in range(3):
 idx=np.flatnonzero(fold==k);raw=np.fromfile(f'fold{k}-ep2.bin',dtype=np.uint8);levels=raw[:4].view(np.int8).astype(np.int32)
 q=np.zeros(1<<18,dtype=np.uint8)
 for j in range(4):q[j::4]=(raw[4:-1]>>(j*2))&3
 cfg=json.load(open(f'fold{k}-ep2.json'));f=M[idx,2:33]&((1<<18)-1);v=levels[q[f]]
 z=v.sum(axis=1)*cfg['scale']+cfg['bias']+.3
 Z[idx]=z
 X[idx]=np.stack([v[:,g].sum(axis=1)*cfg['scale']/np.sqrt(len(g))for g in groups],axis=1)
 epoch.append({'fold':k,'scored':len(idx),'trained':N-len(idx),'weightSHA256':hashlib.sha256(raw.tobytes()).hexdigest()})
keep=np.abs(Z)<=p['gateMargin'];X=X[keep];Z=Z[keep];Y=Y[keep]
def sigmoid(z):return 1/(1+np.exp(-np.clip(z,-30,30)))
def loss(z):return float(np.mean(np.maximum(z,0)+np.log1p(np.exp(-np.abs(z)))-Y*z))
def quant(w):
 s=float(np.max(np.abs(w)))/127 or 1.;q=np.clip(np.rint(w/s),-127,127).astype(np.int8);return{'scale':s,'codes':q.tolist()},q.astype(np.float64)*s
out={'scope':'All calibration input logits from base QAT trained on other folds. Only fixed-margin uncertain positions; no fit/held/official labels used. Int8 export weight scales per matrix; float biases rounded six decimals. Same sparse full base at inference.','folds':epoch,'positions':N,'uncertain':len(Y),'baseLoss':loss(Z),'models':{}}
for kind in ['linear','mlp']:
 rng=np.random.default_rng(16801)
 if kind=='linear':pars=[np.zeros(7),np.zeros(1)]
 else:pars=[rng.normal(0,.1,(7,8)),np.zeros(8),np.zeros(8),np.zeros(1)]
 m=[np.zeros_like(a)for a in pars];v=[np.zeros_like(a)for a in pars];step=0
 for e in range(15):
  order=rng.permutation(len(Y))
  for start in range(0,len(Y),256):
   i=order[start:start+256];x=X[i];z=Z[i];y=Y[i]
   if kind=='linear':u=x@pars[0]+pars[1][0]
   else:h0=x@pars[0]+pars[1];h=np.maximum(h0,0);u=h@pars[2]+pars[3][0]
   t=np.tanh(u);pred=sigmoid(z+.8*t);d=(pred-y)*.8*(1-t*t)/len(i)
   if kind=='linear':gr=[x.T@d+.001*pars[0],np.array([d.sum()])]
   else:dh=d[:,None]*pars[2][None,:]*(h0>0);gr=[x.T@dh+.001*pars[0],dh.sum(axis=0),h.T@d+.001*pars[2],np.array([d.sum()])]
   step+=1
   for j,g in enumerate(gr):
    m[j]=.9*m[j]+.1*g;v[j]=.999*v[j]+.001*g*g
    pars[j]-=.01*(m[j]/(1-.9**step))/(np.sqrt(v[j]/(1-.999**step))+1e-8)
 if kind=='linear':
  w,wr=quant(pars[0]);b=np.round(pars[1],6);pred=Z+.8*np.tanh(X@wr+b[0]);model={'kind':kind,'w':w,'b':b.tolist()}
 else:
  w1,w1r=quant(pars[0]);w2,w2r=quant(pars[2]);b1=np.round(pars[1],6);b2=np.round(pars[3],6)
  pred=Z+.8*np.tanh(np.maximum(X@w1r+b1,0)@w2r+b2[0]);model={'kind':kind,'w1':w1,'b1':b1.tolist(),'w2':w2,'b2':b2.tolist()}
 model['loss']=loss(pred);model['changedBoundaryDecisions']=int(np.sum((Z>0)!=(pred>0)));out['models'][kind]=model
(P/'calibration-aggregate.json').write_text(json.dumps(out,indent=2)+'\n')
print({k:v['loss']for k,v in out['models'].items()},'OOF uncertain',len(Y),'baseline',out['baseLoss'])
