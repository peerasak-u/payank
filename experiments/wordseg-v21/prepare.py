from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v19/work';N=D.parent/'wordseg-v16/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','features.mjs','train.py','model.mjs','score.py','audit.py','rules.mjs','gating.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ['v9cascade-q4','v16-q4']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/(id+ext),W/'models'/(id+ext))
for f in ['prior.mjs','train-prior.mjs']:shutil.copy2(D/f,W/f)
shutil.copy2(N/'data/lineage.json',W/'data/v16-lineage.json')
assert (N/'data/train.jsonl').read_bytes()==(W/'data/train.jsonl').read_bytes()
p=W/'hybrid-v3/q4.mjs';s=p.read_text().replace('prune=m.prune){','prune=m.prune,prior=null,priorWeight=0){')
old='const val=sc[i]+edge+span*m.lambda*spanMultiplier+lexWeight*lexical;'
new="let learned=0;if(prior&&priorWeight){const pc=q.priorCache??=new Map();learned=pc.get(key);if(learned===undefined){learned=prior(q.s,c[i],c[j]);pc.set(key,learned)}}const val=sc[i]+edge+span*m.lambda*spanMultiplier+lexWeight*lexical+priorWeight*learned;"
assert old in s;s=s.replace(old,new);p.write_text(s)
p=W/'node-loader-v15.mjs';s=p.read_text().replace("import {gate} from './gating.mjs';","import {gate} from './gating.mjs';import {createPrior} from './prior.mjs';")
s=s.replace('let lx=null;','const prior=createPrior(read(\'prior.bin\'));let lx=null;').replace('v.spanMultiplier,v.prune))','v.spanMultiplier,v.prune,prior,v.priorWeight))')
assert 'prior,v.priorWeight' in s;p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V21']={'sameV19Components':True,'spanSketch':'2x16384 signed int8, source-balanced V16 independent labels'};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V21 prepared')
