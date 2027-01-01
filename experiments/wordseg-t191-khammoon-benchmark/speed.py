import json,hashlib,os,statistics,sys,time,pathlib
t=time.perf_counter_ns()
from khammoon import Segmenter
import numpy as np
import_ms=(time.perf_counter_ns()-t)/1e6
root=pathlib.Path(os.environ.get('PAYANK_WORKDIR','/tmp/payank-next')); sample=root/'sentences.json';rows=json.loads(sample.read_text())
assert len(rows)==100
def ms():return time.perf_counter_ns()/1e6
def bench(mode,func,one,seg):
 result=[]
 for _ in range(4):
  out=func()
  assert all(''.join(t)==s for s,t in zip(rows,out))
 for _ in range(9):
  a=ms(); c=time.process_time_ns();lat=[]
  if mode=='serial':
   for s in rows:
    t=ms();one(s);lat.append(ms()-t)
  else:func()
  d={'wallMs':ms()-a,'cpuMs':(time.process_time_ns()-c)/1e6}
  if lat:
   lat.sort();d.update({'p50':lat[49],'p95':lat[94]})
  result.append(d)
 return {'samples':result,'median':{k:statistics.median(a[k] for a in result) for k in result[0]}}
out={'rows':len(rows),'charsCodepoints':sum(map(len,rows)),'sampleSHA256':hashlib.sha256(sample.read_bytes()).hexdigest(),'python':sys.version,'numpy':np.__version__,'moduleImportMs':import_ms,'cpuAffinity':list(os.sched_getaffinity(0)),'models':{}}
prev=None
for backend in ('onnx','numpy'):
 t=ms();seg=Segmenter(backend=backend);init=ms()-t;t=ms();first=seg(rows[0]);first_ms=ms()-t
 one=seg.segment;batch=lambda:seg.segment_batch(rows);serial=lambda:[one(s) for s in rows]
 single_preds,batch_preds=serial(),batch();assert single_preds==batch_preds
 if prev is None:prev=single_preds
 else:assert prev==single_preds
 out['models'][backend]={'sessionInitMs':init,'firstTokenMs':first_ms,'serial':bench('serial',serial,one,seg),'batch':bench('batch',batch,one,seg)}
 print(backend,out['models'][backend]['serial']['median'],out['models'][backend]['batch']['median'],flush=True)
out['backendAndModeParity']=100
pathlib.Path('speed-khammoon.json').write_text(json.dumps(out,indent=2)+'\n')
