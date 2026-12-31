import json,time,statistics,os
import onnxruntime
from openthai_latte_wordseg_lite import Segmenter
rows=json.load(open('sentences.json'))
chars=sum(map(len,rows))
t=time.perf_counter()
model=Segmenter(unit='short',threads=1)
init=(time.perf_counter()-t)*1000
for s in rows[:10]:model.tokenize(s)
single=[];batch=[]
for rep in range(3):
 times=[];out=[];t=time.perf_counter()
 for s in rows:
  q=time.perf_counter();out.append(model.tokenize(s));times.append((time.perf_counter()-q)*1000)
 ms=(time.perf_counter()-t)*1000
 times.sort();single.append(dict(ms=ms,charsPerSec=chars/(ms/1000),p50=times[49],p95=times[94]))
 if any(''.join(p)!=s for p,s in zip(out,rows)):raise ValueError('lossless failure')
model.tokenize_batch(rows[:10])
for rep in range(3):
 t=time.perf_counter(); out=model.tokenize_batch(rows);ms=(time.perf_counter()-t)*1000
 if any(''.join(p)!=s for p,s in zip(out,rows)):raise ValueError('lossless failure')
 batch.append(dict(ms=ms,charsPerSec=chars/(ms/1000)))
print(json.dumps(dict(model='OpenThai LATTE WordSeg Lite 0.1.2',threads=1,initMs=init,sentences=len(rows),chars=chars,onnxruntime=onnxruntime.__version__,single=single,batch=batch)))
