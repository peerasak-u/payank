import os,pathlib,json,numpy as np,shutil
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));C=pathlib.Path(os.environ.get('PAYANK_FEATURE_CACHE',str(W/'payank-t26-cache')));A=pathlib.Path(os.environ.get('T45_WORKDIR',str(W/'payank-t45-fold-distill')))
x=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);y=np.memmap(A/'noexpert-private.f32',dtype='<f4',mode='r').reshape(-1,2);assert len(x)==len(y)
z=np.memmap(P/'own-features-private.u32',dtype='<u4',mode='r').reshape(-1,84);t=np.memmap(P/'own-targets-private.f32',dtype='<f4',mode='r').reshape(-1,3);assert len(z)==len(t) and np.array_equal(z[:,2],t[:,0])
base=json.load(open(R/'arena-t25-nodict-contrast/package/base/result.json'));cfg=json.load(open(R/'arena-t25-nodict-contrast/package/result.json'))
s=t[:,0];l=t[:,1];teacher=t[:,2];m=np.minimum(np.abs(teacher),2.0)+1.5;hard=(2*s-1)*m
# Multi-unit uncertainty weighting: short remains the desired criterion. Where long and short differ,
# a cut is intentionally positive at smaller margin, rather than treating the coarser annotation as a mistake.
criterion=np.where(s==l,hard,0.6);sig=lambda q:1/(1+np.exp(-np.clip(q,-20,20)))
metadata={'own_train_rows':sum(1 for _ in open(P/'train-final-private.jsonl')),'basePositions':len(x),'ownPositions':len(z),'disputed':int((s!=l).sum()),'ownShortPositive':int(s.sum()),'ownLongPositive':int(l.sum()),'source':'Own T25 preservation on existing train cache and independently authored new labels only; no LATTE. Equal base anchors, matched warm start. Criterion-aware labels lower margin on disputed positive short cuts; this is not a separate neural head.'}
# Shared full feature file, control uses original feature cache directly.
with open(P/'combined-private.u32','wb')as o:
 with open(C/'train.u32','rb')as f:shutil.copyfileobj(f,o,1024*1024)
 o.write(z.tobytes())
for name,v in [('short',hard),('criterion',criterion)]:
 for weight in (2.,6.):
  a=(v+cfg['threshold']-base['bias'])/base['scale'];w=weight*(.5+2*sig(teacher)*(1-sig(teacher)))
  with open(P/f'{name}-{weight:g}-private.f32','wb')as o:
   with open(A/'noexpert-private.f32','rb')as f:shutil.copyfileobj(f,o,1024*1024)
   o.write(np.column_stack([a,w]).astype('<f4').tobytes())
(P/'target-aggregate.json').write_text(json.dumps(metadata,indent=2)+'\n');print(metadata)
