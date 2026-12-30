from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v24/work';N=D.parent/'wordseg-v23/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','features.mjs','train.py','model.mjs','score.py','audit.py','rules.mjs','gating.mjs','prior.mjs','train-prior.mjs','node-loader-v15.mjs','dev-logits-q4.py']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ['v23','v23-q4']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:
  p=B/'models'/(id+ext)
  if p.exists():shutil.copy2(p,W/'models'/p.name)
for f in ['prior.bin','v23-frozen.json','v21-frozen.json']:shutil.copy2(B/'models'/f,W/'models'/f)
shutil.copy2(B/'models/frozen.json',W/'models/v24-frozen.json')
l=json.load(open(W/'data/lineage.json'));l['V27']={'precisionAblation':'same frozen V23 wide weights, group32/64 or original Q8 selected layers, no changed data'};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V27 fixed wide precision controls prepared')
