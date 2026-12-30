"""Attach original synthetic corpus to clean V6, preserving the clean dev snapshot."""
from pathlib import Path
import json,hashlib,shutil
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v6-clean/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
assert 'wiki-new' not in json.loads((B/'data/lineage.json').read_text())['sourceCounts']
def read(p):
 for l in p.open():yield json.loads(l)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
dev=B/'data/dev.jsonl';old=B/'data/train.jsonl';new=D/'data/train.jsonl';diag=D/'data/diagnostic.jsonl'
seen={r['text'] for r in read(dev)}|{r['text'] for r in read(diag)}
counts={};chars=0;out=W/'data/train.jsonl'
with out.open('w') as f:
 for p in old,new:
  for r in read(p):
   if r['text'] in seen:continue
   assert ''.join(r['tokens'])==r['text'];seen.add(r['text']);counts[r['source']]=counts.get(r['source'],0)+1;chars+=len(r['text'])
   f.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n')
shutil.copy2(dev,W/'data/dev.jsonl')
(W/'data/lineage.json').write_text(json.dumps({'cleanV6TrainSha256':sha(old),'cleanV6DevSha256':sha(dev),'originalV8TrainSha256':sha(new),'originalV8DiagnosticSha256':sha(diag),'trainSha256':sha(out),'devSha256':sha(W/'data/dev.jsonl'),'sourceCounts':counts,'chars':chars,'note':'Original synthetic multi-register grammar, no external sentence source; clean dev unchanged.'},indent=2))
for name in ['train.py','prepare.mjs','features.mjs','runtime.mjs','model.mjs','variant.mjs','span.mjs','span_train.mjs','test.mjs','score.py','audit.py','pack.mjs','node-loader.mjs','dev_logits.py','calibrate.mjs','freeze-v6.mjs','predict-v6.mjs','benchmark-v6.sh']:
 shutil.copy2(B/name,W/name)
shutil.copytree(B/'payank',W/'payank',dirs_exist_ok=True)
print(json.dumps(json.load(open(W/'data/lineage.json')),indent=2))
