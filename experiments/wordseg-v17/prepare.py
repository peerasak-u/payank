from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v15/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','features.mjs','train.py','model.mjs','score.py','audit.py','rules.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ['v8-q4','v9cascade-q4']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/(id+ext),W/'models'/(id+ext))
p=W/'hybrid-v3/q4.mjs';s=p.read_text()
s=s.replace('lexWeight=0){','lexWeight=0,spanMultiplier=1,prune=m.prune){').replace('gapCandidates({...q,out},m.prune)','gapCandidates({...q,out},prune)').replace('*m.spanScale*m.lambda;','*m.spanScale;').replace('+edge+span+lexWeight*lexical','+edge+span*m.lambda*spanMultiplier+lexWeight*lexical')
assert 'spanMultiplier=1' in s and '+span*m.lambda*spanMultiplier' in s
p.write_text(s)
p=W/'node-loader-v15.mjs';s=p.read_text().replace('lx,v.lexWeight||0))','lx,v.lexWeight||0,v.spanMultiplier,v.prune))');assert 'v.spanMultiplier' in s;p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V17']={'sameV13Components':True,'spanCalibration':'independent dev only'};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V17 prepared')
