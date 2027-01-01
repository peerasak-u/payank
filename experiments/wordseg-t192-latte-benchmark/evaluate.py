import hashlib,json,statistics,sys,time,pathlib,os
import numpy as np
import onnxruntime as ort
sys.path.insert(0,'/tmp/payank-next/latte-site')
from openthai_latte_wordseg_lite import Segmenter
ROOT=pathlib.Path('/tmp/payank-next')
sys.path.insert(0,str(ROOT/'verification/benchmark'))
from thaiws import load_set,word_counts,boundary_counts,f1
names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm']
rule={'tud':'short','pud':'long','ws160':'short','vistec':'long','bestdd':'short','orchidndd':'long','khm':'minimal'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
t=time.perf_counter();seg=Segmenter(unit='short',threads=1);init=time.perf_counter()-t
r={'revision':'d5f39bcfb592763845ad7a5048726b0f62fd47a2','version':'0.1.2','threads':1,'onnxruntime':ort.__version__,'numpy':np.__version__,'cpuAffinity':list(os.sched_getaffinity(0)),'sessionInitSec':init,'modes':{},'metricSha256':sha(ROOT/'verification/benchmark/thaiws.py'),'unitRule':rule}
for mode in ['short','long','minimal']:
 r['modes'][mode]={'sets':{}}
 for name in names:
  data=ROOT/f'verification/benchmark/data/{name}.jsonl'
  rows=load_set(name);wc=np.zeros(3,np.int64);bc=wc.copy();started=time.perf_counter();chars=0;h=hashlib.sha256()
  for start in range(0,len(rows),512):
   chunk=rows[start:start+512];texts=[x['text'] for x in chunk];pred=seg.tokenize_batch(texts,unit=mode)
   assert len(pred)==len(chunk)
   for text,tok in zip(texts,pred):
    assert ''.join(tok)==text
    assert all(not any(c.isspace() for c in t) or (len(t)==1 and t.isspace()) for t in tok)
    h.update(json.dumps(tok,ensure_ascii=False).encode());h.update(b'\n')
   pr=[{'tokens':x} for x in pred];wc+=word_counts(chunk,pr).sum(0);bc+=boundary_counts(chunk,pr).sum(0);chars+=sum(map(len,texts))
   if start and start%4096==0:print(mode,name,start,len(rows),round(time.perf_counter()-started,2),flush=True)
  r['modes'][mode]['sets'][name]={'rows':len(rows),'chars':chars,'wordCounts':wc.tolist(),'boundaryCounts':bc.tolist(),'wordF1':float(f1(wc)),'boundaryF1':float(f1(bc)),'inferenceAndScoreSec':time.perf_counter()-started,'sourceSHA256':sha(data),'predictionSHA256':h.hexdigest()}
  pathlib.Path('partial-aggregate.json').write_text(json.dumps(r,indent=2)+'\n');print(mode,name,json.dumps(r['modes'][mode]['sets'][name]),flush=True)
 assert sum(x['rows'] for x in r['modes'][mode]['sets'].values())==40073
 for k in ['word','boundary']:
  r['modes'][mode][k+'F1']=statistics.mean(x[k+'F1'] for x in r['modes'][mode]['sets'].values())
  r['modes'][mode][k+'F1Pooled']=float(f1(np.sum([x[k+'Counts'] for x in r['modes'][mode]['sets'].values()],axis=0)))
 pathlib.Path('partial-aggregate.json').write_text(json.dumps(r,indent=2)+'\n')
 print('MODE DONE',mode,r['modes'][mode]['wordF1'],r['modes'][mode]['boundaryF1'],flush=True)
r['modes']['unitRule']={'sets':{k:r['modes'][v]['sets'][k]for k,v in rule.items()}}
for k in ['word','boundary']:
 r['modes']['unitRule'][k+'F1']=statistics.mean(x[k+'F1'] for x in r['modes']['unitRule']['sets'].values())
 r['modes']['unitRule'][k+'F1Pooled']=float(f1(np.sum([x[k+'Counts'] for x in r['modes']['unitRule']['sets'].values()],axis=0)))
pathlib.Path('official-aggregate.json').write_text(json.dumps(r,indent=2)+'\n')
print('DONE',[(k,v['wordF1'],v['boundaryF1'])for k,v in r['modes'].items()],flush=True)
