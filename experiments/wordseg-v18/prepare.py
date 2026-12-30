from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v17/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','features.mjs','train.py','model.mjs','score.py','audit.py','rules.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for id in ['v8-q4','v9cascade-q4']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/(id+ext),W/'models'/(id+ext))
shutil.copy2(D/'gating.mjs',W/'gating.mjs')
p=W/'hybrid-v3/q4.mjs';s=p.read_text();old='out[i]=(1-alpha)*out[i]+alpha*z[i]-threshold;';new='{const a=typeof alpha===\'number\'?alpha:alpha[i];out[i]=(1-a)*out[i]+a*z[i]-threshold;}'
assert old in s;s=s.replace(old,new);p.write_text(s)
p=W/'node-loader-v15.mjs';s=p.read_text().replace("import {other,post} from './rules.mjs';","import {other,post} from './rules.mjs';import {gate} from './gating.mjs';")
s=s.replace("let z=x;if(models.length>1)","let z=x,a=v.alpha;if(models.length>1)").replace("z=Float32Array.from(x,(a,i)=>(1-v.beta)*a+v.beta*y[i])","z=Float32Array.from(x,(p,i)=>(1-v.beta)*p+v.beta*y[i]);a=gate(x,y,v.gate)").replace("hy.decodeWith(q,z,v.alpha,","hy.decodeWith(q,z,a,")
assert 'a=gate(x,y,v.gate)' in s;p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V18']={'sameV17Components':True,'confidenceGating':'independent full dev only'};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V18 prepared')
