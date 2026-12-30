from pathlib import Path
import json
W=Path(__file__).resolve().parent/'work';l=json.load(open(W/'data/lineage.json'));m=l['V16']['multiplier']
p=W/'data/train.index.jsonl';q=p.with_suffix('.tmp')
with p.open() as f,q.open('w') as o:
 for line in f:
  r=json.loads(line);r['weight']*=m[r['source']];o.write(json.dumps(r,separators=(',',':'))+'\n')
q.replace(p)
l['V20']={'correctedCompoundOnly':True,'correctionStats':json.load(open(W/'data/compound-correction.json')),'sourceSha256':'a9afaf7191a4e2d9d976a893a58fb68039bce657784ca8af7cab48d35e0a2e66','sameText':True}
(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
