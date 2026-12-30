from pathlib import Path
import shutil,json,hashlib
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v18/work';N=D.parent/'wordseg-v16/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','features.mjs','train.py','model.mjs','score.py','audit.py','rules.mjs','gating.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ['v8-q4','v9cascade-q4']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/(id+ext),W/'models'/(id+ext))
f=json.load(open(N/'models/frozen.json'));assert f['selection']['id']=='dilated-span'
for n in ['train.jsonl','dev.jsonl']:
 assert (N/'data'/n).read_bytes()==(W/'data'/n).read_bytes(),n
for ext in ['.json','.bin']:shutil.copy2(N/'models'/('dilated'+ext),W/'models'/('v16'+ext))
shutil.copy2(N/'models/frozen.json',W/'models/v16-frozen.json')
for p in ['quantize-q4.py','dev-logits-q4.py']:shutil.copy2(D.parent/'wordseg-v11'/p,W/p)
l=json.load(open(W/'data/lineage.json'));l['V19']={'sourceBalancedComponent':'V16, same text/word labels','fullDevPairSelection':True};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V19 prepared')
