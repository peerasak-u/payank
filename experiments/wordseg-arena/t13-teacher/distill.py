"""Fresh T13 calibrated targets, aligned with T12 student windows. No official data."""
import json,hashlib,pathlib,collections,re,numpy as np,torch
from train import H,B,D,M,Net,sha,atom_json,read
T=B/'t12-data';prep=json.load(open(H/'prepared.json'));freeze=json.load(open(M/'frozen-fit.json'));assert freeze['bestWeightsSha']==sha(M/'best.pt') and prep['trainSourceSha']==sha(T/'train.jsonl') and prep['studentRunsSha']==sha(T/'train.runs.jsonl')
model=Net();model.load_state_dict(torch.load(M/'best.pt',map_location='cpu',weights_only=True));model.eval();ix=read(D/'train.index.jsonl');rs=read(D/'train.runs.jsonl');x=np.memmap(D/'train.x.bin',mode='r',dtype='<u2').reshape(-1,6);h=np.memmap(D/'train.hard.bin',mode='r',dtype='uint8');y=np.memmap(D/'train.y.bin',mode='r',dtype='uint8')
logits=[np.full(r['n'],np.nan,np.float32) for r in rs];hard=[np.zeros(r['n'],bool) for r in rs];gold=[np.zeros(r['n'],np.uint8) for r in rs]
buckets=collections.defaultdict(list)
for w in ix:buckets[w['pad']].append(w)
th=freeze['fit']['threshold']
with torch.inference_mode():
 for p,ws in buckets.items():
  for a in range(0,len(ws),128):
   chunk=ws[a:a+128];xx=np.zeros((len(chunk),p,6),np.int64)
   for k,w in enumerate(chunk):xx[k,:w['length']]=x[w['offset']:w['offset']+w['length']]
   z=model(torch.from_numpy(xx)).numpy()-th
   for k,w in enumerate(chunk):
    i=w['runId'];lo=w['lo'];hi=w['hi'];j=lo-w['start'];end=hi-w['start'];o=w['offset'];assert np.isnan(logits[i][lo:hi]).all();logits[i][lo:hi]=z[k,j:end];hard[i][lo:hi]=h[o+j:o+end];gold[i][lo:hi]=y[o+j:o+end]
assert all(np.isfinite(v).all() for v in logits)
sr=read(T/'train.runs.jsonl');si=read(T/'train.index.jsonl');assert len(sr)==len(rs) and all((a['runKey'],a['n'])==(b['runKey'],b['n']) for a,b in zip(rs,sr))
sy=np.memmap(T/'train.y.bin',mode='r',dtype='uint8').reshape(-1,12);sm=np.memmap(T/'train.mask.bin',mode='r',dtype='uint8').reshape(-1,12)
out=np.zeros(sy.shape,np.float16);stats=collections.Counter();curated={'authored-t4-curated','authored-t5-curated','authored-t7-curated'}
for w in si:
 i=w['runId'];r=sr[i];o=w['offset'];n=w['length'];s=w['start'];full=r.get('qualityReviewed',False) or r['source'] in curated
 if full:out[o:o+n]=np.where(sy[o:o+n]>0,6.,-6.);stats['hardWindows']+=1;continue
 for j in range(n):
  a,b=r['sy'][s+j];z=logits[i][a:b];hm=hard[i][a:b];out[o+j,:b-a]=np.where(hm,np.where(gold[i][a:b]>0,6.,-6.),z)
  stats['hardOffsets']+=int(hm.sum());stats['coveredOffsets']+=b-a
 stats['mixedWindows']+=1
assert np.isfinite(out).all();p=H/'teacher-t13-t12.f16';out.tofile(p)
meta={'teacherWeightsSha':freeze['bestWeightsSha'],'teacherFitFreezeSha':sha(M/'frozen-fit.json'),'teacherTrainSha':prep['trainSourceSha'],'studentTrainSha':sha(T/'train.jsonl'),'studentRunsSha':sha(T/'train.runs.jsonl'),'targetSha':sha(p),'shape':list(out.shape),'calibratedThreshold':th,'windows':dict(stats),'note':'Fresh never-official-tested T13, raw calibrated logits with reviewed/curated windows hard ±6 and verified legal cut offsets hard ±6; exact T12 alignment; no official data.'};atom_json(p.with_suffix('.json'),meta);atom_json(H/'ready.json',meta|{'fit':freeze['fit'],'held':json.load(open(M/'held-report.json'))['held']});print(json.dumps(meta),flush=True)
