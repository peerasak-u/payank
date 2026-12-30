from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v25/hybrid';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','runtime-small.mjs','features.mjs','train.py','train-small.py','model.mjs','score.py','audit.py','rules.mjs','gating.mjs','prior.mjs','train-prior.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ['v23-q4','small-i8']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/(id+ext),W/'models'/(id+ext))
for f in ['prior.bin','v24-frozen.json','small-i8-training.json']:shutil.copy2(B/'models'/f,W/'models'/f)
shutil.copy2(B/'models/frozen.json',W/'models/v25-frozen.json')
p=W/'hybrid-v3/q4.mjs';s=p.read_text().replace('priorWeight=0){','priorWeight=0,lexMode=\'constant\'){')
old='const val=sc[i]+edge+span*m.lambda*spanMultiplier+lexWeight*lexical+priorWeight*learned;'
new="""let lf=1;if(lexical&&lexMode!=='constant'){let g=-Infinity;for(let k=c[i]+1;k<c[j];k++)if(legal(q.s,k))g=Math.max(g,out[k]);if(g!==-Infinity){if(lexMode==='resist')lf=g>1?.25:1;else if(lexMode==='uncertainty')lf=g>1?.25:g< -1?.5:1.25;else if(lexMode==='reinforce')lf=g<=0?1.5:.5;}}const val=sc[i]+edge+span*m.lambda*spanMultiplier+lexWeight*lexical*lf+priorWeight*learned;"""
assert old in s;s=s.replace(old,new);p.write_text(s)
p=W/'node-loader-v15.mjs';s=p.read_text().replace('prior,v.priorWeight))','prior,v.priorWeight,v.lexMode))');assert 'v.lexMode' in s;p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V29']={'confidenceAdaptiveLexical':'fixed V25 weights, independent full dev only'};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V29 fixed adaptive lex prepared')
