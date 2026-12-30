from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v21/work';N=D.parent/'wordseg-v23/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
# Use actual wide feature hashing and wide architecture, preserve independent V3 decoder.
for f in ['runtime.mjs','features.mjs','train.py','model.mjs','score.py','audit.py']:shutil.copy2(N/f,W/f)
for f in ['rules.mjs','gating.mjs','prior.mjs','train-prior.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (N/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
assert (N/'data/train.jsonl').read_bytes()==(B/'data/train.jsonl').read_bytes();assert (N/'data/dev.jsonl').read_bytes()==(B/'data/dev.jsonl').read_bytes()
for ext in ['.json','.bin']:shutil.copy2(N/'models'/('dilated'+ext),W/'models'/('v23'+ext))
shutil.copy2(N/'models/frozen.json',W/'models/v23-frozen.json')
shutil.copy2(B/'models/prior.bin',W/'models/prior.bin');shutil.copy2(B/'data/v16-lineage.json',W/'data/v16-lineage.json')
shutil.copy2(B/'models/frozen.json',W/'models/v21-frozen.json')
for f in ['quantize-q4.py','dev-logits-q4.py','patch-runtime.py']:shutil.copy2(D.parent/'wordseg-v11'/f,W/f)
p=W/'node-loader-v15.mjs';s=p.read_text().replace("let z=x,a=v.alpha;if(models.length>1)","let z=x,a=v.alpha;if(models.length>1)") # one model: scalar alpha path already supported
p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V24']={'wideQ4':'V23 same independent words and texts','v3Prior':'audited fixed V21 lineage, no training on benchmark'};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V24 prepared wide CNN + lattice')
