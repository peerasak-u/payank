"""Train-only codebook calibration: same frozen T75 float teacher and same 2-bit runtime."""
import json,pathlib,numpy as np,shutil
P=pathlib.Path.cwd();W=P.parent;D=W/'payank-t75-clean-broad-growth';T=W/'payank-t57-numeric-structure/packages/file-combo';bits=18;H=1<<bits
f=json.loads((D/'frozen-fit.json').read_text());id=next(i for i in f['selected']if i.startswith('expanded-b18-')and i.endswith('float'));p=D/'final'/id
cfg=json.loads((p/'result.json').read_text());teacher=np.frombuffer((p/'weights.bin').read_bytes(),dtype='<f4').copy();bias=cfg['bias']-cfg['threshold']
X=np.memmap(D/'clean-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);F=X[:,2:]&(H-1);count=np.bincount(F.reshape(-1),minlength=H).astype(float);obs=count>0;w=teacher[obs]
balance=np.fromfile(W/'payank-t79-balanced-clean/balanced-private.f32',dtype='<f4');assert len(balance)==len(F)
rowmass=np.zeros(H,float)
for c in range(F.shape[1]): rowmass+=np.bincount(F[:,c],weights=balance,minlength=H)
# Each mode allocates the same exact zero + 3 nonzero levels, without increasing package size.
summary=[]
for name,mass in [('count',count),('rows',rowmass),('sqrtcount',np.sqrt(count)),('sqrtrows',np.sqrt(rowmass)),('uniform',obs.astype(float))]:
 mass=mass[obs];best=None
 for neg,pos in [(2,1),(1,2),(1,1)]:
  cv=np.array([*np.linspace(float(w.min()),-.001,neg+1)[:-1],0.,*np.linspace(.001,float(w.max()),pos+1)[1:]],dtype=float);zero=neg
  for _ in range(35):
   j=np.argmin(abs(w[:,None]-cv[None,:]),axis=1)
   for k in range(len(cv)):
    if k==zero:continue
    m=j==k
    if m.any():cv[k]=np.sum(w[m]*mass[m])/np.sum(mass[m])
   cv[:neg]=np.minimum(cv[:neg],-.00001);cv[neg+1:]=np.maximum(cv[neg+1:],.00001)
  if len(cv)==3:cv=np.insert(cv,zero,0.)
  scale=max(abs(cv))/127 or 1.;levels=np.rint(cv/scale).clip(-127,127).astype(np.int8);levels[np.argmin(abs(levels))]=0
  loss=np.sum(np.min((w[:,None]-levels[None,:]*scale)**2,axis=1)*mass)/mass.sum()
  if best is None or loss<best[0]:best=(loss,scale,levels)
 _,scale,levels=best;code=np.argmin(abs(teacher[:,None]-levels[None,:]*scale),axis=1).astype(np.uint8);code[~obs]=np.where(levels==0)[0][0]
 packed=code[0::4]|(code[1::4]<<2)|(code[2::4]<<4)|(code[3::4]<<6)
 (P/f'{name}-start.bin').write_bytes(levels.tobytes()+packed.tobytes()+b'\0');np.asarray(levels[code],dtype='i1').tofile(P/f'{name}-start-original.bin')
 rawsum=np.zeros(len(X),np.float32)
 for k in range(0,len(X),8192):rawsum[k:k+8192]=teacher[F[k:k+8192]].sum(1)
 m=rawsum+bias;sig=1/(1+np.exp(-np.clip(m,-20,20)));wt=.25+2*sig*(1-sig);g=(2*X[:,0].astype(float)-1)*1.5;g=np.where((X[:,0]==1)&(X[:,1]==0),.6,g)
 np.column_stack([(.8*rawsum+.2*(g-bias))/scale,wt]).astype('<f4').tofile(P/f'{name}-mix-private.f32')
 (P/f'{name}-base.json').write_text(json.dumps({'scale':scale,'bias':bias,'threshold':0,'bits':bits}))
 # training-position prediction MAE and mismatch; does not use held or benchmark.
 est=(levels[code[F]].astype(np.float32).sum(1))*scale+bias
 summary.append(dict(mode=name,levels=levels.tolist(),scale=scale,teacherMarginMAE=float(np.mean(abs(m-est))),signDisagreement=float(np.mean((m>0)!=(est>0)))))
(P/'calibration-aggregate.json').write_text(json.dumps({'scope':'Train-only fixed teacher packing sensitivity; no benchmark or held use in calibration. Exact zero; unseen feature buckets stay zero.','teacher':id,'positions':len(X),'arms':summary},indent=2)+'\n')
