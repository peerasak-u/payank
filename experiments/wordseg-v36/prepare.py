from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v31/work';N=D.parent/'wordseg-v19/work';F=D.parent/'wordseg-v31-speed/work/payload/v31-equivalent-fast';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','runtime-small.mjs','features.mjs','train.py','train-small.py','model.mjs','score.py','audit.py','rules.mjs','gating.mjs','prior.mjs','train-prior.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
# Equivalent runtime kernels, verified digest-identical to V31.
for f in ['runtime.mjs','runtime-small.mjs','prior.mjs']:shutil.copy2(F/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ['v23-q4','small-i8']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/(id+ext),W/'models'/(id+ext))
for id in ['v9cascade-q4','v16-q4']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(N/'models'/(id+ext),W/'models'/(id+ext))
shutil.copy2(N/'features.mjs',W/'features-narrow.mjs');s=(N/'runtime.mjs').read_text().replace('./features.mjs','./features-narrow.mjs');(W/'runtime-narrow.mjs').write_text(s)
for f in ['prior.bin','v24-frozen.json','v25-frozen.json','small-i8-training.json']:shutil.copy2(B/'models'/f,W/'models'/f)
shutil.copy2(B/'models/frozen.json',W/'models/v31-frozen.json');shutil.copy2(N/'models/frozen.json',W/'models/v19-frozen.json')
assert (B/'data/train.jsonl').read_bytes()==(N/'data/train.jsonl').read_bytes();assert (B/'data/dev.jsonl').read_bytes()==(N/'data/dev.jsonl').read_bytes()
# Verify same dev run labels/order across the two feature hashes.
assert (B/'data/dev.runs.jsonl').read_bytes()==(N/'data/dev.runs.jsonl').read_bytes()
s=(F/'node-loader.mjs').read_text().replace("import {createModel} from './runtime.mjs';","import {createModel} from './runtime.mjs';import {createModel as createNarrow} from './runtime-narrow.mjs';").replace("import {runs,featureMatrix} from './features.mjs';","import {runs,featureMatrix} from './features.mjs';import {featureMatrix as narrowFeatures} from './features-narrow.mjs';")
s=s.replace("(id==='small-i8'?createSmall:createModel)","(id==='small-i8'?createSmall:id==='v23-q4'?createModel:createNarrow)")
# Build explicit fixed weighted mixture at same arithmetic as dev objective.
a=s.index("let z=x,a=v.alpha;");b=s.index("out.push(...hy.decodeWith",a)
s=s[:a]+"""const y=models[1].logits(s,features);let z=Float32Array.from(x,(p,i)=>(1-v.beta)*p+v.beta*y[i]);const a=v.alpha;if(models.length>2&&v.extraWeight){const nf=narrowFeatures(s,true),z0=models[2].logits(s);const z1=models.length>3?models[3].logits(s):null;z=Float32Array.from(z,(p,i)=>(1-v.extraWeight)*p+v.extraWeight*(z1?(z0[i]+z1[i])/2:z0[i]));}"""+s[b:]
# Narrow model own logits creates compatible features; optional feature reuse added later if needed.
(W/'node-loader-v15.mjs').write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V36']={'userApprovedFloppyCap':1440000,'fixedV31AndV19Components':True,'sameIndependentTextWordLabels':True};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V36 floppy ensemble prepared')
