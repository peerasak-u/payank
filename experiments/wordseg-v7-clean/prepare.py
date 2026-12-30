from pathlib import Path
import shutil,json,hashlib
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v6-clean/work';W=D/'work';(W/'models').mkdir(parents=True,exist_ok=True);(W/'data').mkdir(exist_ok=True)
f=B/'models/frozen.json';assert f.exists()
presel=json.loads((D.parent/'wordseg-v6-clean/v6-preselection.json').read_text());assert next(r for r in presel['candidates'] if r['variant']=='baseline')['frozenSha256']==hashlib.sha256(f.read_bytes()).hexdigest()
for name in ['features.mjs','runtime.mjs','model.mjs','span.mjs','score.py','audit.py','predict-v6.mjs','benchmark-v6.sh']:
 shutil.copy2(B/name,W/name)
for name in ['context.mjs','train-context.mjs','dev-context.mjs','node-loader-v7.mjs','freeze-v7.mjs']:shutil.copy2(D/name,W/name)
shutil.copytree(B/'payank',W/'payank',dirs_exist_ok=True)
for name in ['train.jsonl','dev.jsonl','lineage.json','dev.runs.jsonl']:shutil.copy2(B/'data'/name,W/'data'/name)
for name in ['dilated.bin','dilated.json','dilated-parity.json','dilated-training.json','dilated-dev-logits.bin','span.bin']:shutil.copy2(B/'models'/name,W/'models'/name)
shutil.copy2(f,W/'data/base-frozen.json');(W/'data/prepared.ok').touch()
