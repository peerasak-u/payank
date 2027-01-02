import pathlib,numpy as np,json
d=pathlib.Path('.');r=[]
for seed in [6101,7103]:
 for k in range(3):
  f=pathlib.Path(f'../T323-neural-capacity/fit{k}-s{seed}-expert-private.npz');q=np.load(f)
  keys=['E']+[name+str(i) for i in range(4) for name in ['D','A','B','a','b']]+['w','b']
  assert set(keys)==set(x for x in q.files if not x.endswith('_scale'))
  parts=[]
  for x in keys:assert q[x].dtype==np.int8;parts.extend([q[x+'_scale'].astype('<f4').tobytes(),q[x].tobytes()])
  p=d/f'cnn-f{k}-s{seed}-private.bin';p.write_bytes(b''.join(parts));assert p.stat().st_size==20349
  r.append({'fold':k,'seed':seed,'bytes':p.stat().st_size})
(d/'cnn-pack-aggregate.json').write_text(json.dumps(r,indent=2)+'\n')
