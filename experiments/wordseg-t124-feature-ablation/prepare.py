"""T114 fixed epoch-8 own granularity teachers: exact-zero identical 2bit recipe. No eval labels used in quantization."""
import pathlib,json,numpy as np,struct,hashlib
P=pathlib.Path.cwd();X=np.memmap(P.parent/'payank-t114-granularity-ablation/trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
bits=18;H=1<<bits;mask=H-1
f=json.loads((P/'teacher-fit.json').read_text())
summary={'scope':'Fixed epoch-8 calibrated b18 own clean granularity teachers. Teacher-only + identical common 80/20 hard-label target mix. No held/official.','positions':len(X),'arms':[]}
groups=json.loads((P/'feature-config.json').read_text())['groups']
for variant,drops in groups.items():
 id=variant+'-ep8';assert id in f['selected'];p=P/'teacher-final'/id
 cfg=json.loads((p/'result.json').read_text());teacher=np.fromfile(p/'weights.bin',dtype='<f4').copy();assert len(teacher)==H;bias=cfg['bias']-cfg['threshold']
 keep=[i for i in range(41) if i not in drops];F=np.ascontiguousarray(X[:,2:][:,keep]&mask);counts=np.bincount(F.reshape(-1),minlength=H).astype(np.float64);obs=counts>0;w=teacher[obs];mass=counts[obs];best=None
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
 _,scale,levels=best;code=np.argmin(abs(teacher[:,None]-levels[None,:].astype(float)*scale),axis=1).astype(np.uint8);code[~obs]=np.where(levels==0)[0][0];packed=code[0::4]|(code[1::4]<<2)|(code[2::4]<<4)|(code[3::4]<<6);(P/f'{variant}-start.bin').write_bytes(levels.tobytes()+packed.tobytes()+b'\0');np.asarray(levels[code],dtype='i1').tofile(P/f'{variant}-start-original.bin')
 # score teacher exactly on clean train, with chosen threshold in bias
 rawsum=np.zeros(len(X),np.float32)
 for k in range(0,len(X),8192):rawsum[k:k+8192]=teacher[F[k:k+8192]].sum(1)
 m=rawsum+bias;sig=1/(1+np.exp(-np.clip(m,-20,20)));wt=.25+2*sig*(1-sig);g=(2*X[:,0].astype(float)-1)*1.5;g=np.where((X[:,0]==1)&(X[:,1]==0),.6,g)
 for mode,s in [('teacher',rawsum),('mix',.8*rawsum+.2*(g-bias))]:
  np.column_stack([s/scale,wt]).astype('<f4').tofile(P/f'{variant}-{mode}-private.f32')
 summary['arms'].append({'bits':bits,'variant':variant,'teacherId':id,'teacherSha256':hashlib.sha256((p/'weights.bin').read_bytes()).hexdigest(),'keptColumns':keep,'observedCoefficients':int(obs.sum()),'unobservedCoefficients':int((~obs).sum()),'levels':levels.tolist(),'scale':scale,'bias':bias,'teacherFitFrozenThresholdIncluded':True,'rawPackedBytes':len(packed)+5})
 (P/f'{variant}-base.json').write_text(json.dumps({'scale':scale,'bias':bias,'threshold':0,'bits':bits},separators=(',',':')))
(P/'target-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print(summary)
