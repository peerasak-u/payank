from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v31/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','runtime-small.mjs','features.mjs','train.py','train-small.py','model.mjs','score.py','audit.py','rules.mjs','gating.mjs','prior.mjs','train-prior.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ['v23-q4','small-i8']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/(id+ext),W/'models'/(id+ext))
for f in ['prior.bin','v24-frozen.json','small-i8-training.json']:shutil.copy2(B/'models'/f,W/'models'/f)
shutil.copy2(B/'models/frozen.json',W/'models/v31-frozen.json');shutil.copy2(B/'models/v25-frozen.json',W/'models/v25-frozen.json')
# The V25 fixed gate returns .5. Preserve configured alpha explicitly.
p=W/'node-loader-v15.mjs';s=p.read_text().replace('a=gate(x,y,v.gate)','a=v.gate===\'fixed\'?v.alpha:gate(x,y,v.gate)');p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V34']={'fixedV31WeightsAndLogits':'independent threshold extension'};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V34 prepared')
