"""Post-freeze reference inference on exact exported JS features and weights."""
import json,pathlib,sys,torch,numpy as np
from dev_logits import load
M=pathlib.Path('models');D=pathlib.Path('bench-cache')
f=json.load(open(M/'frozen.json'));ids=sorted(set(k for v in f['variants'] for k in v['parts']));models=[load(id) for id in ids]
with torch.inference_mode():
 for name in sys.argv[1:]:
  x=np.fromfile(D/(name+'.x.bin'),dtype='<u2').reshape(-1,6);idx=[json.loads(l) for l in (D/(name+'.index.jsonl')).open()];buckets={}
  for r in idx:buckets.setdefault(r['pad'],[]).append(r)
  out=[np.empty(len(x),dtype='<f4') for _ in models]
  for pad,rs in buckets.items():
   for i in range(0,len(rs),512):
    batch=rs[i:i+512];a=np.zeros((len(batch),pad,6),np.int64)
    for j,r in enumerate(batch):a[j,:r['length']]=x[r['offset']:r['offset']+r['length']]
    t=torch.from_numpy(a)
    for model,o in zip(models,out):
     z=model(t).cpu().numpy()
     for j,r in enumerate(batch):o[r['offset']:r['offset']+r['length']]=z[j,:r['length']]
  for id,o in zip(ids,out):o.tofile(D/(name+'.'+id+'.logits.bin'))
  print(name,len(x),'logits',flush=True)
