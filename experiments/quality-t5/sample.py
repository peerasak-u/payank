"""Fixed, stratified train-only audit. Sample rows uniformly within source, never access benchmark."""
from pathlib import Path
import json,random,collections,hashlib
base=Path('s3/data/train.jsonl'); rows=collections.defaultdict(list)
for i,l in enumerate(base.open()):
 r=json.loads(l);rows[r['source']].append((i,r))
rng=random.Random(20270111); out=[]
for source,pool in sorted(rows.items(),key=lambda kv:-len(kv[1])):
 # 15 largest sources, 10 smaller; uniform across rows (not disagreement-restricted).
 n=15 if len(pool)>15000 else 10
 for i,r in rng.sample(pool,n):
  out.append(dict(id=len(out),row=i,source=source,rowSha=hashlib.sha256(r['text'].encode()).hexdigest(),text=r['text'],tokens=r['tokens'],weight=r.get('weight',1)))
Path('quality-t5/sample.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print('sample',len(out),'counts',dict(collections.Counter(x['source'] for x in out)),'baseSHA',hashlib.sha256(base.read_bytes()).hexdigest())
