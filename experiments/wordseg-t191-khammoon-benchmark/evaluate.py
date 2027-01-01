import hashlib,json,statistics,sys,time,pathlib,os
from khammoon import Segmenter
import numpy as np
ROOT=pathlib.Path(os.environ.get('PAYANK_WORKDIR','/tmp/payank-next'))
sys.path.insert(0,str(ROOT/'verification/benchmark'))
from thaiws import load_set,word_counts,boundary_counts,f1
names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
t=time.perf_counter();seg=Segmenter(backend='onnx');init=time.perf_counter()-t
r={'revision':'52e6550d3cd41d3a22d0649cb06bcdb67b3bef46','version':'0.1.0','backend':seg.backend,'threshold':seg.threshold,'sessionInitSec':init,'sets':{},'metricSha256':sha(ROOT/'verification/benchmark/thaiws.py')}
for name in names:
 data=ROOT/f'verification/benchmark/data/{name}.jsonl'
 rows=load_set(name);wc=np.zeros(3,np.int64);bc=wc.copy();started=time.perf_counter();chars=0;h=hashlib.sha256()
 for start in range(0,len(rows),512):
  chunk=rows[start:start+512];texts=[x['text'] for x in chunk];pred=seg.segment_batch(texts)
  assert len(pred)==len(chunk)
  for text,tok in zip(texts,pred):
   assert ''.join(tok)==text
   assert all(not any(c.isspace() for c in t) or (len(t)==1 and t.isspace()) for t in tok)
   h.update(json.dumps(tok,ensure_ascii=False).encode());h.update(b'\n')
  pr=[{'tokens':x} for x in pred];wc+=word_counts(chunk,pr).sum(0);bc+=boundary_counts(chunk,pr).sum(0);chars+=sum(map(len,texts))
  if start and start%2048==0:print(name,start,len(rows),round(time.perf_counter()-started,2),flush=True)
 r['sets'][name]={'rows':len(rows),'chars':chars,'wordCounts':wc.tolist(),'boundaryCounts':bc.tolist(),'wordF1':float(f1(wc)),'boundaryF1':float(f1(bc)),'inferenceAndScoreSec':time.perf_counter()-started,'sourceSHA256':sha(data),'predictionSHA256':h.hexdigest()}
 pathlib.Path('partial-aggregate.json').write_text(json.dumps(r,indent=2)+'\n');print(name,json.dumps(r['sets'][name]),flush=True)
assert sum(x['rows'] for x in r['sets'].values())==40073
for k in ['word','boundary']:
 r[k+'F1']=statistics.mean(x[k+'F1'] for x in r['sets'].values())
 r[k+'F1Pooled']=float(f1(np.sum([x[k+'Counts'] for x in r['sets'].values()],axis=0)))
pathlib.Path('official-aggregate.json').write_text(json.dumps(r,indent=2)+'\n')
print('DONE',r['wordF1'],r['boundaryF1'],flush=True)
