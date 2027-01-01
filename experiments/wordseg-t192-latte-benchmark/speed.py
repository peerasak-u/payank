import json,hashlib,os,statistics,sys,time,pathlib
t=time.perf_counter_ns()
import numpy as np
import onnxruntime as ort
sys.path.insert(0,'/tmp/payank-next/latte-site')
from openthai_latte_wordseg_lite import Segmenter
import_ms=(time.perf_counter_ns()-t)/1e6
root=pathlib.Path('/tmp/payank-next'); sample=root/'sentences.json';rows=json.loads(sample.read_text())
assert len(rows)==100 and sum(map(len,rows))==7146 and hashlib.sha256(sample.read_bytes()).hexdigest()=='d4e40d086ce6c5512cd643cb458ef488990ba44b314cd3c15d1ef46fc2eefb60'
assert list(os.sched_getaffinity(0))==[8]
def ms():return time.perf_counter_ns()/1e6
def bench(mode,func,one):
 result=[]
 for _ in range(4):
  out=func();assert len(out)==len(rows) and all(''.join(t)==s for s,t in zip(rows,out))
 for _ in range(9):
  a=ms(); c=time.process_time_ns();lat=[]
  if mode=='serial':
   for s in rows:
    t=ms();one(s);lat.append(ms()-t)
  else:func()
  d={'wallMs':ms()-a,'cpuMs':(time.process_time_ns()-c)/1e6}
  if lat:lat.sort();d.update({'p50':lat[49],'p95':lat[94]})
  result.append(d)
 return {'samples':result,'median':{k:statistics.median(a[k] for a in result) for k in result[0]}}
t=ms();seg=Segmenter(unit='short',threads=1);init=ms()-t;t=ms();first=seg.tokenize(rows[0]);first_ms=ms()-t
one=seg.tokenize;batch=lambda:seg.tokenize_batch(rows);serial=lambda:[one(s)for s in rows]
a,b=serial(),batch();assert all(''.join(t)==s for p in [a,b]for t,s in zip(p,rows))
diff=sum(x!=y for x,y in zip(a,b))
out={'rows':len(rows),'charsCodepoints':sum(map(len,rows)),'sampleSHA256':hashlib.sha256(sample.read_bytes()).hexdigest(),'python':sys.version,'numpy':np.__version__,'onnxruntime':ort.__version__,'moduleImportMs':import_ms,'cpuAffinity':list(os.sched_getaffinity(0)),'mode':'short (default)','threads':1,'sessionInitMs':init,'firstTokenMs':first_ms,'serialBatchDifferingRows':diff,'serial':bench('serial',serial,one),'batch':bench('batch',batch,one)}
pathlib.Path('speed-latte.json').write_text(json.dumps(out,indent=2)+'\n');print(out['serial']['median'],out['batch']['median'],'diff',diff,flush=True)
