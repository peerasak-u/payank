import numpy as np,json
from pathlib import Path
P=Path('../T449-duration-full-fit');H=1<<20
M=np.memmap(P/'fit-matrix-private.u32',mode='r',dtype='<u4').reshape(-1,43);weights=np.fromfile(P/'fit-weight-private.f32',dtype='<f4')
assert len(M)==len(weights)==55243
ix=M[:,2:33].astype(np.int64)&(H-1)
res={}
for seed in [6101,7103]:
 for arm in ['D','A']:
  n=f'{arm}-s{seed}';r=np.fromfile(n+'-ep16.bin',dtype='u1');v=np.fromfile(n+'-latent-private.f32',dtype='<f4');c=json.loads(Path(n+'-ep16.json').read_text());assert len(v)==H and len(r)==H+8 and np.all(r[8:]<8)
  lev=r[:8].view('i1').astype(np.int32);assert lev[0]==-127 and lev[4]==0 and lev[7]==64 and np.all(np.diff(lev)>0)
  q=lev[r[8:]];p=q[ix].sum(axis=1)*c['scale'];latent=v[ix].astype(np.float64).sum(axis=1);diff=p-latent;res[n]={'codebook':lev.tolist(),'weightedMSE':float(np.average(np.square(diff),weights=weights)),'weightedMAE':float(np.average(np.abs(diff),weights=weights))}
out={'scope':'same FIT quantization geometry only; no prediction accuracy or held','distortion':res}
Path('distortion-aggregate.json').open('x').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
