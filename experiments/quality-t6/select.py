"""Rank independent train-only weak labels by fresh T1 teacher disagreement; no official input or metric."""
import numpy as np,pathlib,json,random,hashlib
root=pathlib.Path(__file__).resolve().parent.parent;sd=root/'s10/data';targets=root/'s10/models/teacher-train-logits.f16';meta=json.load(open(targets.with_suffix('.json')));assert hashlib.sha256(targets.read_bytes()).hexdigest()==meta['targetSha'];assert hashlib.sha256((sd/'train.runs.jsonl').read_bytes()).hexdigest()==meta['studentRunsSha']
rd=lambda p:[json.loads(l) for l in open(p)];runs=rd(sd/'train.runs.jsonl');idx=rd(sd/'train.index.jsonl');off=np.cumsum([0]+[r['n'] for r in runs]);raw=np.fromfile(targets,dtype='<f2').reshape(-1,12);mask=np.fromfile(sd/'train.mask.bin',dtype=np.uint8).reshape(-1,12);z=np.zeros(off[-1],np.float16);legal=np.zeros(off[-1],np.uint8)
for r in idx:
 ri=r['runId'];sy=runs[ri]['sy'];st=r['start'];o=r['offset']
 for j in range(r['lo'],r['hi']):
  a,b=sy[j];z[off[ri]+a:off[ri]+b]=raw[o+j-st,:b-a];legal[off[ri]+a:off[ri]+b]=mask[o+j-st,:b-a]
pools={k:[] for k in ('wiki','tatoeba','talpco-weakword')}
for i,r in enumerate(runs):
 if r['source'] not in pools or not 14<=r['n']<=90:continue
 a=z[off[i]:off[i+1]];g=set(r['gold']);p={0,r['n']}|{int(x) for x in np.flatnonzero((a[1:]>0)&(legal[off[i]+1:off[i+1]]>0))+1}|{j for j in g if j not in (0,r['n']) and not legal[off[i]+j]};dis=g^p;dis.discard(0);dis.discard(r['n']);strong=[j for j in dis if legal[off[i]+j] and abs(float(a[j]))>=2.0]
 if not strong:continue
 score=sum(min(8,abs(float(a[j]))) for j in strong)/(1+.1*r['n']);pools[r['source']].append((score,i,sorted(p),strong))
chosen=[];rng=random.Random(20270112)
for source,v in pools.items():
 v.sort(reverse=True);top=v[:max(120,len(v)//25)];rng.shuffle(top);chosen.extend({'runId':i,'teacherCuts':p,'strongDisagree':d,'source':source,'score':s} for s,i,p,d in top[:20])
(root/'quality-t6/selected-runs.json').write_text(json.dumps(chosen,indent=2));print({k:len(v) for k,v in pools.items()},len(chosen))
