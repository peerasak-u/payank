"""Research-only dequantized NumPy forward cost on fixed own-train Thai runs (not production tokenizer)."""
import numpy as np, pathlib, json, time, statistics
P=pathlib.Path('.')
# Extract deterministic 100 full runs, excluding padding, from fixed own source complement (not benchmark). 
runs=[]
for l in open('../T299-nested-context-teacher/teacher-runs-private.jsonl'):
 r=json.loads(l)
 if r['fold']!=0 and len(r['x'])>=10:runs.append(np.asarray([r['x']],dtype='i2'))
 if len(runs)==100:break
assert len(runs)==100
DILS=[1,2,4,8]
def load(path):
 q=np.load(path)
 keys=[k for k in q.files if not k.endswith('_scale')]
 return {k:q[k].astype('f4')*q[k+'_scale'][0]for k in keys}
models={16:load('../T304-novel-architecture/fit0-s6101-expert-private.npz'),32:load('fit0-s6101-expert-private.npz')}
def shift(a,k):
 z=np.zeros_like(a)
 if k>0:z[:,k:]=a[:,:-k]
 elif k<0:z[:,:k]=a[:,-k:]
 else:return a
 return z
def predict(p,x):
 valid=(x>0)[...,None];a=p['E'][x]*valid
 for l,d in enumerate(DILS):
  dw=p[f'D{l}'];ss=[shift(a,k)for k in(-d,0,d)];h=sum(s*dw[j]for j,s in enumerate(ss))
  u=h@p[f'A{l}']+p[f'a{l}'];v=np.maximum(u,0)*valid
  a=np.maximum(a+v@p[f'B{l}']+p[f'b{l}'],0)*valid
 return a@p['w']+p['b'][0]
for p in models.values():
 for x in runs: assert np.isfinite(predict(p,x)).all()
ms={16:[],32:[]}
for repeat in range(9):
 for arm in ([16,32] if repeat%2==0 else [32,16]):
  t=time.perf_counter();checksum=sum(float(predict(models[arm],x).sum())for x in runs);ms[arm].append((time.perf_counter()-t)*1000)
result={'scope':'Research-only CPU NumPy forward on 100 own-training Thai runs, single-thread via OPENBLAS_NUM_THREADS and OMP_NUM_THREADS. Quantized tensors dequantized once to float32; excludes full tokenizer, per-model loading, JS/WASM overhead. Not production or int8 latency.','runs':len(runs),'positions':sum(x.shape[1]for x in runs),'medianMs100Runs':{str(k):statistics.median(a)for k,a in ms.items()},'allMs100Runs':ms}
(P/'cpu-cost-aggregate.json').write_text(json.dumps(result,indent=2)+'\n')
print(result)
