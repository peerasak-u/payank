"""Align independently produced T1 soft targets back to char-rate windows. No official benchmark access."""
from pathlib import Path
import json,numpy as np,hashlib
from checkpoint import sha,atom_json
root=Path(__file__).resolve().parent.parent;sd=root/'s3/data';cd=root/'s7/data';td=root/'s4/models';M=root/'s7/models'
meta=json.load(open(td/'teacher-train-logits.json'));assert meta['targetSha']==sha(td/'teacher-train-logits.f16') and meta['studentRunsSha']==sha(sd/'train.runs.jsonl') and meta['studentTrainSha']==sha(cd/'train.jsonl');assert meta['studentTrainSha']==sha(sd/'train.jsonl')
read=lambda p:[json.loads(l) for l in open(p)];sr=read(sd/'train.runs.jsonl');cr=read(cd/'train.runs.jsonl');assert len(sr)==len(cr)
for a,b in zip(sr,cr):assert (a['n'],a['gold'],a['source'],a['runKey'])==(b['n'],b['gold'],b['source'],b['runKey'])
off=np.cumsum([0]+[r['n'] for r in sr]);z=np.zeros(off[-1],np.float16);seen=np.zeros(off[-1],np.uint8);raw=np.fromfile(td/'teacher-train-logits.f16',dtype='<f2').reshape(-1,12)
for w in read(sd/'train.index.jsonl'):
 ri=w['runId'];sy=sr[ri]['sy'];st=w['start'];base=w['offset']
 for j in range(w['lo'],w['hi']):
  a,b=sy[j];z[off[ri]+a:off[ri]+b]=raw[base+j-st,:b-a];seen[off[ri]+a:off[ri]+b]+=1
assert (seen==1).all();idx=read(cd/'train.index.jsonl');out=np.zeros(sum(w['length'] for w in idx),np.float16)
for w in idx:
 ri=w['runId'];a=w['start'];n=w['length'];o=w['offset'];out[o:o+n]=z[off[ri]+a:off[ri]+a+n]
p=M/'teacher-train-logits.f16';out.tofile(p);atom_json(p.with_suffix('.json'),{'originalTargetSha':meta['targetSha'],'teacherBestSha':meta['teacherBestSha'],'studentTrainSha':sha(cd/'train.jsonl'),'studentRunsSha':sha(cd/'train.runs.jsonl'),'studentIndexSha':sha(cd/'train.index.jsonl'),'targetSha':sha(p),'shape':list(out.shape)});print('PASS exact raw-run identity and covered teacher character logits',out.shape)
