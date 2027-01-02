import numpy as np,json,hashlib
from pathlib import Path
P=Path('../T449-duration-full-fit');H=1<<20
for l in (P/'models-freeze-private.sha256').read_text().splitlines():
 h,n=l.split();assert hashlib.sha256((P/n).read_bytes()).hexdigest()==h
a=np.memmap(P/'fit-matrix-private.u32',mode='r',dtype='<u4').reshape(-1,43)
assert len(a)==55243; assert json.loads((P/'readiness-aggregate.json').read_text())['excludedOldCertRoots']
# use only feature indices, no label targets
ix=a[:,2:33].astype(np.int64)&(H-1);left=[21,23,25,27,29];right=[22,24,26,28,30]
out=[]
for seed in [6101,7103]:
 for ep in [4,16]:
  raw=np.fromfile(P/f'C-s{seed}-ep{ep}.bin',dtype='u1');assert len(raw)==H+8 and np.all(raw[8:]<8)
  W=raw[:8].view('i1').astype(np.int32)[raw[8:]]
  l=W[ix[:,left]];r=W[ix[:,right]]
  m=( (l>0).sum(axis=1)>=2) | ((l<0).sum(axis=1)>=2) | ((r>0).sum(axis=1)>=2) | ((r<0).sum(axis=1)>=2)
  absall=int(np.abs(l).sum()+np.abs(r).sum())
  remain=int(np.maximum(0,l.max(axis=1)).sum()-np.minimum(0,l.min(axis=1)).sum()+np.maximum(0,r.max(axis=1)).sum()-np.minimum(0,r.min(axis=1)).sum())
  assert 0<=remain<=absall
  out.append({'seed':seed,'epoch':ep,'gaps':len(a),'sameSignAtLeastTwoFraction':float(m.mean()),'literalAbsCodeMass':absall,'redundantAbsoluteFraction':(absall-remain)/absall,'pass':m.mean()>=.20 and (absall-remain)/absall>=.10})
r={'scope':'known original eligible FIT feature indices and frozen code tables only; no label read, predictions, or new fit','checkpointHashParity':True,'groups':{'left':left,'right':right},'records':out,'pass':all(z['pass']for z in out)}
Path('readiness-aggregate.json').open('x').write(json.dumps(r,indent=2)+'\n');print(json.dumps(r))
