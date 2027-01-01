"""Preserve frozen T48 raw sums, target only independently agreed mistakes. No external teacher."""
import pathlib,json,numpy as np,os
P=pathlib.Path(__file__).resolve().parent;W=P.parent;C=pathlib.Path(os.environ.get('PAYANK_FEATURE_CACHE',str(W/'payank-t26-cache')));T=pathlib.Path(os.environ.get('T48_PACKAGE',str(W/'payank-t48-runtime-trim/packages/f32')))
cfg=json.load(open(T/'result.json'));raw=(T/'weights.bin').read_bytes();levels=np.frombuffer(raw,dtype='i1',count=4).astype(np.float32);packed=np.frombuffer(raw,dtype='u1',offset=4);inds=np.arange(1<<20,dtype=np.uint32);code=(packed[inds>>2]>>((inds&3)*2))&3;w=levels[code];scale=cfg['scale'];bias=cfg['bias']-cfg['threshold']
x=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);z=np.memmap(P/'own-features-private.u32',dtype='<u4',mode='r').reshape(-1,84);t=np.memmap(P/'own-targets-private.f32',dtype='<f4',mode='r').reshape(-1,3);assert len(z)==len(t)
def sums(a):return w[a[:,3:44]].sum(axis=1,dtype=np.float32)
sig=lambda q:1/(1+np.exp(-np.clip(q,-20,20)))
f=P/'local-preserve-private.f32'
with f.open('wb')as o:
 for k in range(0,len(x),32768):
  a=sums(x[k:k+32768]);p=sig(a*scale+bias);weight=.15+3*p*(1-p);o.write(np.column_stack([a,weight]).astype('<f4').tobytes())
a=sums(z);m=a*scale+bias;s=t[:,0];l=t[:,1];wrong=(m>0)!=s;desired=np.where(s>0,.35,-.35);step=np.where(wrong,np.clip(desired-m,-1.8,1.8),0.)
metadata={'scope':'Local error correction around frozen T48 anchors, exact raw sum target on previous train; reg=0 so control is exact. Fresh consensus labels only. Disputed short-vs-long cuts get lower target margin and weight. No official training or external teacher.','oldPositions':len(x),'freshPositions':len(z),'freshWrongBefore':int(wrong.sum()),'freshCriterionDiff':int((s!=l).sum()),'variants':[]}
for name,mul in [('short-3',3),('short-10',10),('criterion-3',3),('criterion-10',10)]:
 v=step.copy();wt=(.5+2*sig(m)*(1-sig(m)))*mul
 if name.startswith('criterion'):
  v=np.where(s!=l,v*.35,v);wt=np.where(s!=l,wt*.5,wt)
 target=a+v/scale
 import shutil
 with open(P/f'local-{name}-private.f32','wb')as o:
  with f.open('rb')as g:shutil.copyfileobj(g,o,1024*1024)
  o.write(np.column_stack([target,wt]).astype('<f4').tobytes())
 metadata['variants'].append({'id':name,'mass':float(wt.sum())})
(P/'local-target-aggregate.json').write_text(json.dumps(metadata,indent=2)+'\n');print(metadata)
