"""Exact-zero 2-bit codebook from a clean-room float teacher. Only clean training features/labels."""
import pathlib,json,numpy as np,struct
P=pathlib.Path.cwd();W=P.parent;D=W/'payank-t66-quality-ablation';X=np.memmap(D/'expanded/clean-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);f=json.loads((D/'frozen-fit.json').read_text())
summary={'scope':'Clean-only teacher weights from T66 expanded consensus, no old-label or external model targets. Zero level exact, quantizer fits observed training features only, unobserved features remain zero. Teacher-only vs hard-short/teacher mixture distillation.','positions':len(X),'arms':[]}
for bits in [16,18,20]:
 H=1<<bits;mask=H-1
 if bits<20:
  id=next(i for i in f['selected']if i.startswith(f'expanded-b{bits}-')and i.endswith('float'));p=D/'final'/id;cfg=json.loads((p/'result.json').read_text());teacher=np.frombuffer((p/'weights.bin').read_bytes(),dtype='<f4').copy();bias=cfg['bias']-cfg['threshold']
 else:
  id=next(i for i in f['selected']if i.startswith('expanded-b20-')and i.endswith('packed'));base=id.replace('-packed','');v=np.fromfile(D/'expanded'/(base+'-float-private.f32'),dtype='<f4');teacher=v[:-1];bias=float(v[-1])
 assert len(teacher)==H
 F=X[:,2:]&mask;counts=np.bincount(F.reshape(-1),minlength=H).astype(np.float64);obs=counts>0;w=teacher[obs];mass=counts[obs];best=None
 for neg,pos in [(2,1),(1,2),(1,1)]:
  cv=np.array([*np.linspace(float(w.min()),-.001,neg+1)[:-1],0.,*np.linspace(.001,float(w.max()),pos+1)[1:]],dtype=np.float64)
  zero=neg
  for _ in range(35):
   j=np.argmin(abs(w[:,None]-cv[None,:]),axis=1)
   for k in range(len(cv)):
    if k==zero:continue
    m=j==k
    if m.any():cv[k]=np.sum(w[m]*mass[m])/np.sum(mass[m])
   cv[:neg]=np.minimum(cv[:neg],-.00001);cv[neg+1:]=np.maximum(cv[neg+1:],.00001)
  if len(cv)==3:cv=np.insert(cv,zero,0.)
  scale=max(abs(cv))/127 or 1.;levels=np.rint(cv/scale).clip(-127,127).astype(np.int8);levels[np.argmin(abs(levels))]=0
  z=np.min((w[:,None]-levels.astype(float)[None,:]*scale)**2,axis=1);loss=np.sum(z*mass)/mass.sum()
  if best is None or loss<best[0]:best=(loss,scale,levels)
 _,scale,levels=best;code=np.argmin(abs(teacher[:,None]-levels[None,:].astype(float)*scale),axis=1).astype(np.uint8);code[~obs]=np.where(levels==0)[0][0];packed=code[0::4]|(code[1::4]<<2)|(code[2::4]<<4)|(code[3::4]<<6);(P/f'b{bits}-start.bin').write_bytes(levels.tobytes()+packed.tobytes()+b'\0');np.asarray(levels[code],dtype='i1').tofile(P/f'b{bits}-start-original.bin')
 # score teacher exactly on clean train, with chosen threshold in bias
 rawsum=np.zeros(len(X),np.float32)
 for k in range(0,len(X),8192):rawsum[k:k+8192]=teacher[F[k:k+8192]].sum(1)
 m=rawsum+bias;sig=1/(1+np.exp(-np.clip(m,-20,20)));wt=.25+2*sig*(1-sig);g=(2*X[:,0].astype(float)-1)*1.5;g=np.where((X[:,0]==1)&(X[:,1]==0),.6,g)
 for mode,s in [('teacher',rawsum),('mix',.8*rawsum+.2*(g-bias))]:
  np.column_stack([s/scale,wt]).astype('<f4').tofile(P/f'b{bits}-{mode}-private.f32')
 summary['arms'].append({'bits':bits,'teacherId':id,'observedCoefficients':int(obs.sum()),'unobservedCoefficients':int((~obs).sum()),'levels':levels.tolist(),'scale':scale,'bias':bias,'teacherFitFrozenThresholdIncluded':bits<20,'rawPackedBytes':len(packed)+5})
 (P/f'b{bits}-base.json').write_text(json.dumps({'scale':scale,'bias':bias,'threshold':0,'bits':bits},separators=(',',':')))
(P/'target-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print(summary)
