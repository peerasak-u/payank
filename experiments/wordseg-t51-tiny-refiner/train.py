import os
for n in ['OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS']:os.environ[n]='1'
import numpy as np,pathlib,json,time
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))
N=49;A=np.memmap(P/'train-private.f32',dtype='<f4',mode='r').reshape(-1,N+5);rows=[json.loads(l)for l in open(R/'quality-t23-refine/train.jsonl')];idx=A[:,0].astype(np.int32)
rev=np.array([r.get('qualityReviewed',False)or r['source'].startswith('authored-')or 'reviewed'in r['source']for r in rows],dtype=bool)[idx]
src=sorted(set(r['source']for r in rows));sid={s:i for i,s in enumerate(src)};si=np.array([sid[r['source']]for r in rows],np.int32)[idx];w0=np.array([r.get('weight',1)for r in rows],np.float32)[idx]
mass=np.bincount(si,weights=w0,minlength=len(src));mp=mass>0;mult=np.ones(len(src));mult[mp]=np.clip((np.median(mass[mp])/mass[mp])**.5,.5,2.5)
margin=A[:,4].copy();gold=A[:,2].copy();length=A[:,3].astype(np.int32);assert length.min()>=0 and length.max()<4;sig=lambda z:1/(1+np.exp(-np.clip(z,-20,20)));base=sig(margin)
# Reviewed labels are strong; weak labels blend toward frozen student to prevent wholesale convention drift.
target=(np.where(rev,.95,.65)*gold+np.where(rev,.05,.35)*base).astype(np.float32)
sample=(w0*mult[si]*np.where(rev,2.0,.65)*(.35+4*base*(1-base))).astype(np.float32);sample*=len(sample)/sample.sum()
rng0=20270101
for H in [16,32]:
 for aux in [0,.18]:
  name=f'refine-h{H}-aux{int(aux>0)}';rng=np.random.default_rng(rng0);W=(rng.standard_normal((N,H))*.13).astype(np.float32);b=np.zeros(H,np.float32);v=np.zeros(H,np.float32);c=np.zeros(1,np.float32);U=(rng.standard_normal((H,4))*.05).astype(np.float32);d=np.zeros(4,np.float32);params=[W,b,v,c,U,d];moment=[np.zeros_like(p)for p in params];var=[np.zeros_like(p)for p in params];step=0
  for ep in range(1,9):
   start=time.time();order=rng.permutation(len(A));loss=0.;n=0
   for j in range(0,len(order),2048):
    ids=order[j:j+2048];X=np.ascontiguousarray(A[ids,5:],np.float32);y=target[ids];sw=sample[ids];z0=margin[ids];L=length[ids];h=X@W+b;h=np.maximum(h,0);delta=h@v+c[0];z=z0+delta;p=sig(z);g=sw*(p-y)/len(ids)+.001*delta/len(ids)
    gradV=h.T@g;gradC=np.array([g.sum()],np.float32);dh=g[:,None]*v[None,:]
    if aux:
     a=h@U+d;a-=a.max(1,keepdims=True);p2=np.exp(a);p2/=p2.sum(1,keepdims=True);p2[np.arange(len(ids)),L]-=1;p2*=aux*sw[:,None]/len(ids);gradU=h.T@p2;gradD=p2.sum(0);dh+=p2@U.T
    else:gradU=np.zeros_like(U);gradD=np.zeros_like(d)
    dh*=h>0;gradW=X.T@dh+.00002*W;gradB=dh.sum(0);grads=[gradW,gradB,gradV,gradC,gradU,gradD];step+=1;lr=.003*(.45+.55*(1-(ep-1)/8))
    for p0,m0,v0,g0 in zip(params,moment,var,grads):
     m0*=.9;m0+=.1*g0;v0*=.999;v0+=.001*g0*g0;p0-=lr*(m0/(1-.9**step))/(np.sqrt(v0/(1-.999**step))+1e-8)
    loss+=float(np.sum(-sw*(y*np.log(np.maximum(p,1e-7))+(1-y)*np.log(np.maximum(1-p,1e-7)))));n+=len(ids)
   print(name,ep,'loss',loss/n,'sec',round(time.time()-start,2),flush=True)
   if ep in [2,4,8]:
    # Auxiliary classifier is training-only. Serialize fixed 49×H hidden + H bias + H residual + bias.
    np.concatenate([W.ravel(),b,v,c]).astype('<f4').tofile(P/f'{name}-ep{ep}.bin')
print('done',len(A))
