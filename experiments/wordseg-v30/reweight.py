from pathlib import Path
import json
W=Path(__file__).resolve().parent/'work';l=json.load(open(W/'data/lineage.json'));m=l['V16']['multiplier'];p=W/'data/train.index.jsonl';q=p.with_suffix('.tmp')
with p.open() as f,q.open('w') as o:
 for line in f:
  r=json.loads(line);r['weight']*=m.get(r['source'],1.0);o.write(json.dumps(r,separators=(',',':'))+'\n')
q.replace(p)
