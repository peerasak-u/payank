import numpy as np,json,pathlib,hashlib
P=pathlib.Path.cwd();p=json.load(open('preregister.json'));groups=p['groups']
B=P.parent/'payank-t131-corrected-qat-dropPairs';raw=np.fromfile(B/'zeroSparse-ep2.bin',dtype=np.uint8);levels=raw[:4].view(np.int8).astype(np.int32);q=np.zeros(1<<18,dtype=np.uint8)
for j in range(4):q[j::4]=(raw[4:-1]>>(j*2))&3
cfg=json.load(open(B/'trimmed/zeroSparse-ep2/result.json'))
def prep(path):
 m=np.memmap(path,dtype='<u4',mode='r').reshape(-1,43);v=levels[q[m[:,2:33]&((1<<18)-1)]];z=v.sum(axis=1)*cfg['scale']+cfg['bias']-cfg['threshold'];x=np.stack([v[:,g].sum(axis=1)*cfg['scale']/np.sqrt(len(g))for g in groups],axis=1);y=np.asarray(m[:,0],np.float64);l=np.asarray(m[:,1],np.int8);bins=np.digitize(z,[-.6,0,.6]);gate=np.abs(z)<=1.2
 return x,z,y,l,bins,gate
old=prep('../payank-t122-active-distill/trusted-features-private.u32');new=prep('../payank-t158-natural-budget/trusted-features-private.u32')
rng=np.random.default_rng(1690);ix=[];jx=[];strata={}
for s,l in [(0,0),(1,0),(1,1)]:
 for b in range(4):
  a=np.flatnonzero(old[5]&(old[2]==s)&(old[3]==l)&(old[4]==b));c=np.flatnonzero(new[5]&(new[2]==s)&(new[3]==l)&(new[4]==b));n=min(len(a),len(c));ix.extend(rng.choice(a,n,replace=False));jx.extend(rng.choice(c,n,replace=False));strata[f'{s}{l}:{b}']=int(n)
assert len(ix)==len(jx)>0
def sigmoid(z):return 1/(1+np.exp(-np.clip(z,-30,30)))
def quant(w):
 s=float(np.max(np.abs(w)))/127 or 1.;q=np.clip(np.rint(w/s),-127,127).astype(np.int8);return{'scale':s,'codes':q.tolist()},q.astype(np.float64)*s
out={'scope':'Frozen sparse base, natural vs old matched uncertain positions by S/L and signed margin bins; no fit labels. Two fixed seeds, int8 nonlinear heads.','matchedPositions':len(ix),'naturalGatePositions':int(new[5].sum()),'oldGatePositions':int(old[5].sum()),'strata':strata,'models':{}}
for kind,data,idx in [('repeat',old,np.array(ix)),('natural',new,np.array(jx))]:
 X,Z,Y=data[0][idx],data[1][idx],data[2][idx]
 def loss(z):return float(np.mean(np.maximum(z,0)+np.log1p(np.exp(-np.abs(z)))-Y*z))
 for seed in p['seeds']:
  rng=np.random.default_rng(seed);pars=[rng.normal(0,.1,(7,8)),np.zeros(8),np.zeros(8),np.zeros(1)];m=[np.zeros_like(a)for a in pars];v=[np.zeros_like(a)for a in pars];step=0
  for e in range(15):
   order=rng.permutation(len(Y))
   for start in range(0,len(Y),256):
    i=order[start:start+256];x=X[i];z=Z[i];y=Y[i];h0=x@pars[0]+pars[1];h=np.maximum(h0,0);u=h@pars[2]+pars[3][0];t=np.tanh(u);pred=sigmoid(z+.8*t);d=(pred-y)*.8*(1-t*t)/len(i);dh=d[:,None]*pars[2][None,:]*(h0>0);gr=[x.T@dh+.001*pars[0],dh.sum(axis=0),h.T@d+.001*pars[2],np.array([d.sum()])];step+=1
    for j,g in enumerate(gr):
     m[j]=.9*m[j]+.1*g;v[j]=.999*v[j]+.001*g*g;pars[j]-=.01*(m[j]/(1-.9**step))/(np.sqrt(v[j]/(1-.999**step))+1e-8)
  w1,w1r=quant(pars[0]);w2,w2r=quant(pars[2]);b1=np.round(pars[1],6);b2=np.round(pars[3],6)
  pred=Z+.8*np.tanh(np.maximum(X@w1r+b1,0)@w2r+b2[0])
  out['models'][kind+'-'+str(seed)]={'kind':'mlp','w1':w1,'b1':b1.tolist(),'w2':w2,'b2':b2.tolist(),'baseLoss':loss(Z),'loss':loss(pred),'changedBoundaryDecisions':int(np.sum((Z>0)!=(pred>0)))}
(P/'calibration-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(len(ix),{k:v['loss']for k,v in out['models'].items()})
