"""Dev-only calibration of a compact two-model mixture. No benchmark/diagnostic."""
import json,pathlib,numpy as np,torch
from train import Dataset,Segmenter,SEED,THRESHOLDS
M=pathlib.Path('models')
def load(id):
 c=json.load(open(M/(id+'.json')));b=(M/(id+'.bin')).read_bytes();m=Segmenter(c['useSyllable'])
 state=m.state_dict()
 for k,t in c['tensors'].items():
  a=np.frombuffer(b,dtype='<f4' if t['type']=='f32' else np.int8,count=t['n'],offset=t['offset']).astype(np.float32)
  if t['type']=='i8':a*=np.float32(t['scale'])
  state[k]=torch.from_numpy(a.reshape(t['shape']))
 m.load_state_dict(state);return m.eval()
dev=Dataset('dev');models=[load('char'),load('syllable')];scores=[[np.full(r['n'],-1e9,np.float32) for r in dev.runs] for _ in models]
with torch.inference_mode():
 for x,y,mask,idx in dev.batches(SEED,False):
  for k,m in enumerate(models):
   o=m(x).cpu().numpy()
   for j,i in enumerate(idx):
    r=dev.idx[i];a=r['start'];lo=r['lo'];hi=r['hi'];v=o[j,lo-a:hi-a].copy();v[~(mask[j,lo-a:hi-a].numpy()>0)]=-1e9;scores[k][r['runId']][lo:hi]=v
results=[]
for alpha in [.25,.5,.75]:
 for th in THRESHOLDS:
  counts={}
  for r,a,b in zip(dev.runs,*scores):
   z=(1-alpha)*a+alpha*b;n=r['n'];cut=[0]+[int(x) for x in np.flatnonzero(z[1:]>th)+1]+[n];g=r['gold'];p=set(zip(cut[:-1],cut[1:]));q=set(zip(g[:-1],g[1:]));c=counts.setdefault(r['source'],[0,0,0,0,0]);c[0]+=len(p&q);c[1]+=len(p);c[2]+=len(q);c[3]+=p==q;c[4]+=1
  per={k:{'f1':2*c[0]/(c[1]+c[2]),'runs':c[4],'exact':c[3]/c[4]} for k,c in counts.items()}
  results.append({'id':'ensemble','alpha':alpha,'threshold':th,'dev':{'f1':sum(x['f1'] for x in per.values())/len(per),'sources':per}})
best=max(results,key=lambda x:x['dev']['f1'])
(M/'ensemble.json').write_text(json.dumps(best,indent=2));print('ensemble',best)
