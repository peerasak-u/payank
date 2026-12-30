"""Dev-only compact hybrid of fixed independently trained V8/V9/V10 CNNs.
No teacher distillation, no official test data. Use V8 text corpus for overlap
audit (V9 and V10 have byte-identical word texts/labels; aux/masks only).
"""
from pathlib import Path
import shutil,hashlib,json,sys
D=Path(__file__).resolve().parent;W=D/'work';(W/'models').mkdir(parents=True,exist_ok=True);(W/'data').mkdir(exist_ok=True)
B=D.parent/'wordseg-v8/work';V5=D.parent/'wordseg-v5-clean';V9=D.parent/'wordseg-v9'
sources={'v8':(B,'dilated'),'v9joint':(V9/'work-joint','dilated-joint'),'v9cascade':(V9/'work-cascade','dilated-morphcascade'),'v10masked':(D.parent/'wordseg-v10/work','dilated')}
for name in ['features.mjs','runtime.mjs','train.py','model.mjs','audit.py','score.py','predict-v6.mjs','benchmark-v6.sh']:shutil.copy2(V9/'work-cascade'/name,W/name)
shutil.copytree(V5/'hybrid-v3',W/'hybrid-v3',dirs_exist_ok=True);shutil.copytree(V5/'lex',W/'lex',dirs_exist_ok=True);shutil.copytree(B/'payank',W/'payank',dirs_exist_ok=True)
for name in ['train.jsonl','dev.jsonl','lineage.json','dev.runs.jsonl','dev.x.bin','dev.y.bin','dev.mask.bin','dev.morph.bin','dev.morphmask.bin','dev.index.jsonl']:shutil.copy2(B/'data'/name,W/'data'/name)
for name in ['quantize-q4.py','dev-logits-q4.py','calibrate-hybrid.mjs','node-loader-v11.mjs','freeze-v11.mjs']:shutil.copy2(D/name,W/name)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
meta={}
for k,(folder,model) in sources.items():
 p=folder/'models/frozen.json'
 if not p.exists():
  if '--allow-incomplete' in sys.argv:continue
  raise SystemExit('wait for frozen '+k)
 f=json.load(open(p));assert f['sourceFiles']['data/dev.jsonl']==sha(W/'data/dev.jsonl')
 # Word texts and word labels must remain identical to audited independent V8 source.
 def wsig(file):
  h=hashlib.sha256()
  for l in file.open():
   r=json.loads(l);h.update(json.dumps([r['text'],r['tokens']],ensure_ascii=False,separators=(',',':')).encode());h.update(b'\n')
  return h.hexdigest()
 assert wsig(folder/'data/train.jsonl')==wsig(B/'data/train.jsonl')
 for ext in ['.bin','.json','-dev-logits.bin','-parity.json','-training.json']:shutil.copy2(folder/'models'/(model+ext),W/'models'/(k+ext))
 meta[k]={'originalFrozenSha256':sha(p),'originalModelId':model,'originalWeightsSha256':sha(W/'models'/(k+'.bin'))}
(W/'data/component-lineage.json').write_text(json.dumps({'components':meta,'rule':'all predeclared eligible CNNs with same independent V8 text/word labels and clean dev; no benchmark scores accessed; prior V3 q4 audited independently and lex source separate'},indent=2))
(W/'data/prepared.ok').touch();print(json.dumps(meta,indent=2))
