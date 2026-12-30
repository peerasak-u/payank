from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v24/work';N=D/'work';W=D/'hybrid';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','features.mjs','train.py','model.mjs','score.py','audit.py','rules.mjs','gating.mjs','prior.mjs','train-prior.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
assert (N/'data/train.jsonl').read_bytes()==(W/'data/train.jsonl').read_bytes();assert (N/'data/dev.jsonl').read_bytes()==(W/'data/dev.jsonl').read_bytes()
for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/('v23-q4'+ext),W/'models'/('v23-q4'+ext));shutil.copy2(N/'models'/('dilated'+ext),W/'models'/('small-i8'+ext))
shutil.copy2(N/'runtime-small.mjs',W/'runtime-small.mjs');shutil.copy2(N/'train.py',W/'train-small.py');shutil.copy2(N/'models/dilated-training.json',W/'models/small-i8-training.json');shutil.copy2(B/'models/prior.bin',W/'models/prior.bin');shutil.copy2(B/'models/frozen.json',W/'models/v24-frozen.json')
p=W/'node-loader-v15.mjs';s=p.read_text().replace("import {createModel} from './runtime.mjs';","import {createModel} from './runtime.mjs';import {createSmall} from './runtime-small.mjs';")
s=s.replace("v.parts.map(id=>createModel(JSON.parse(read(id+'.json')),read(id+'.bin')))","v.parts.map(id=>(id==='small-i8'?createSmall:createModel)(JSON.parse(read(id+'.json')),read(id+'.bin')))")
assert "id==='small-i8'?createSmall" in s;p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V25']={'sameV23CleanTextLabelsWeights':True,'smallIndependentCNN':True,'noTeacherDistillation':True};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V25 independent compact hybrid assembled')
