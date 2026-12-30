from pathlib import Path
import json,hashlib
D=Path(__file__).resolve().parent;W=D/'work';p=W/'data/train.jsonl';q=W/'data/v30-original.jsonl'
with p.open('ab') as f:f.write(q.read_bytes())
l=json.load(open(W/'data/lineage.json'));l['V30']={'originalSyntheticEntityAndDialectFrames':True,'newRows':sum(1 for _ in q.open()),'newSourceSha256':hashlib.sha256(q.read_bytes()).hexdigest(),'syntheticWeight':.8,'noCopiedDevOrTest':True}
(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
