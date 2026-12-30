"""Predeclared capacity contrast: larger word-integrity sketch, same neural model.
Copy only an independently dev-frozen baseline, not benchmark-selected weights.
"""
from pathlib import Path
import json,shutil,hashlib
D=Path(__file__).resolve().parent;B=D/'work';W=D/'work-bigspan'
assert (B/'models/frozen.json').exists()
assert not (B/'models/results-benchmark.json').exists(),'prepare before benchmark exposure'
f=json.loads((B/'models/frozen.json').read_text())
assert f['selection']['parts']==['dilated']
(W/'models').mkdir(parents=True,exist_ok=True);(W/'data').mkdir(exist_ok=True)
for name in ['train.py','prepare.mjs','features.mjs','runtime.mjs','model.mjs','variant.mjs','span.mjs','span_train.mjs','test.mjs','score.py','audit.py','pack.mjs','node-loader.mjs','dev_logits.py','calibrate.mjs']:
 shutil.copy2(B/name,W/name)
for name in ['freeze-v6.mjs','predict-v6.mjs','benchmark-v6.sh']:shutil.copy2(D/name,W/name)
shutil.copytree(B/'payank',W/'payank',dirs_exist_ok=True)
for name in ['train.jsonl','dev.jsonl','lineage.json','dev.runs.jsonl']:shutil.copy2(B/'data'/name,W/'data'/name)
for name in ['dilated.json','dilated.bin','dilated-training.json','dilated-parity.json','dilated-dev-logits.bin']:shutil.copy2(B/'models'/name,W/'models'/name)
p=W/'span.mjs';s=p.read_text();assert 'N=131072' in s;p.write_text(s.replace('N=131072','N=262144'))
(W/'data/bigspan-lineage.json').write_text(json.dumps({'baselineFreezeSHA256':hashlib.sha256((B/'models/frozen.json').read_bytes()).hexdigest(),'baselineWeightsSHA256':hashlib.sha256((B/'models/dilated.bin').read_bytes()).hexdigest(),'note':'Same dev-selected CNN weights and same data, double the two-bucket sketch capacity; no benchmark exposure.'},indent=2))
(W/'data/prepared.ok').touch()
