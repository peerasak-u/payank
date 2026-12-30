from pathlib import Path
import shutil,json,hashlib
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v11/work';W=D/'work'
d=json.load(open(B/'models/frozen.json'));assert d['selection']['parts']==['v8-q4','v9cascade-q4']
(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for file in ['runtime.mjs','features.mjs','train.py','model.mjs','score.py','audit.py','node-loader-v11.mjs','dev-logits-q4.py','quantize-q4.py','calibrate-hybrid.mjs','freeze-v11.mjs','predict-v6.mjs','benchmark-v6.sh']:shutil.copy2(B/file,W/file)
for directory in ['hybrid-v3','lex','payank']:shutil.copytree(B/directory,W/directory,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ('v8','v9cascade','v8-q4','v9cascade-q4'):
 for ext in ('.json','.bin','-dev-logits.bin','-parity.json'):
  f=B/'models'/(id+ext)
  if f.exists():shutil.copy2(f,W/'models'/f.name)
for p in (W/'payank/dist').glob('*.js'):
 other=W/'hybrid-v3/base/payank/dist'/p.name;assert p.read_bytes()==other.read_bytes()
for p in [W/'hybrid-v3/base/runtime.mjs',W/'hybrid-v3/base/v1-runtime.mjs']:
 p.write_text(p.read_text().replace('./payank/dist/index.js','../../payank/dist/index.js'))
shutil.rmtree(W/'hybrid-v3/base/payank')
shutil.copy2(D.parent/'wordseg-v13/rules.mjs',W/'rules.mjs')
l=json.load(open(W/'data/lineage.json'));l['V15']={'precisionStudy':'same V11 components, no changed train/dev data; identical duplicate JS deduped'};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V15 prepared fixed precision controls')
