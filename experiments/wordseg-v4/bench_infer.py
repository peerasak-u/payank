"""Post-freeze quantized-reference PyTorch CPU inference using *exact exported*
weights and the features/window padding from JS. Does not read gold labels."""
import json,pathlib,hashlib,sys
import torch,numpy as np
from train import Segmenter
M=pathlib.Path('models');D=pathlib.Path('bench-cache')
assert (M/'frozen.json').exists()
def load(id):
 c=json.load(open(M/(id+'.json')));b=(M/(id+'.bin')).read_bytes()
 assert hashlib.sha256(b).hexdigest()==c['sha256']
 m=Segmenter(c['useSyllable']);state=m.state_dict()
 for k,t in c['tensors'].items():
  a=np.frombuffer(b,dtype='<f4' if t['type']=='f32' else np.int8,count=t['n'],offset=t['offset']).astype(np.float32)
  if t['type']=='i8':a*=np.float32(t['scale'])
  state[k]=torch.from_numpy(a.reshape(t['shape']))
 m.load_state_dict(state);return m.eval()
models=[load('char'),load('syllable')]
with torch.inference_mode():
 for set in sys.argv[1:]:
  x=np.fromfile(D/(set+'.x.bin'),dtype='<u2').reshape(-1,6)
  idx=[json.loads(l) for l in (D/(set+'.index.jsonl')).open()];buckets={}
  for r in idx:buckets.setdefault(r['pad'],[]).append(r)
  out=[np.empty(len(x),dtype='<f4') for _ in models]
  for pad,rs in buckets.items():
   for i in range(0,len(rs),384):
    batch=rs[i:i+384];a=np.zeros((len(batch),pad,6),np.int64)
    for j,r in enumerate(batch):a[j,:r['length']]=x[r['offset']:r['offset']+r['length']]
    t=torch.from_numpy(a)
    for model,o in zip(models,out):
     z=model(t).cpu().numpy()
     for j,r in enumerate(batch):o[r['offset']:r['offset']+r['length']]=z[j,:r['length']]
  for id,o in zip(['char','syllable'],out):o.tofile(D/(set+'.'+id+'.logits.bin'))
  print(set,len(x),'exported logits',flush=True)
