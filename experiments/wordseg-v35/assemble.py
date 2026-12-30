from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v31/work';N=D/'work';W=D/'hybrid';(W/'data').mkdir(parents=True,exist_ok=True);(W/'models').mkdir(exist_ok=True)
for f in ['runtime.mjs','runtime-small.mjs','features.mjs','train.py','train-small.py','model.mjs','score.py','audit.py','rules.mjs','gating.mjs','prior.mjs','train-prior.mjs','node-loader-v15.mjs']:shutil.copy2(B/f,W/f)
for d in ['hybrid-v3','lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
assert (N/'data/train.jsonl').read_bytes()==(W/'data/train.jsonl').read_bytes();assert (N/'data/dev.jsonl').read_bytes()==(W/'data/dev.jsonl').read_bytes()
for id in ['v23-q4','small-i8']:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(B/'models'/(id+ext),W/'models'/(id+ext))
for old,new in [('dilated','small2-i8'),('small-i8-q4','small-q4'),('small2-i8-q4','small2-q4')]:
 for ext in ['.json','.bin','-dev-logits.bin','-parity.json']:shutil.copy2(N/'models'/(old+ext),W/'models'/(new+ext))
for f in ['prior.bin','v24-frozen.json','v25-frozen.json','small-i8-training.json']:shutil.copy2(B/'models'/f,W/'models'/f)
shutil.copy2(B/'models/frozen.json',W/'models/v31-frozen.json');shutil.copy2(N/'train.py',W/'train-small2.py');shutil.copy2(N/'models/dilated-training.json',W/'models/small2-training.json')
p=W/'runtime-small.mjs';s=p.read_text()
old="a[i]=t.type==='f32'?v.getFloat32(t.offset+i*4,true):v.getInt8(t.offset+i)*t.scale;"
new="a[i]=t.type==='f32'?v.getFloat32(t.offset+i*4,true):t.type==='q4g64'?(((v.getUint8(t.offset+(i>>1))>>((i&1)*4))&15)-8)*v.getFloat32(t.scaleOffset+4*Math.floor(i/t.group),true):v.getInt8(t.offset+i)*t.scale;"
assert old in s;s=s.replace(old,new);p.write_text(s)
p=W/'node-loader-v15.mjs';s=p.read_text().replace("id==='small-i8'?createSmall:createModel","id.startsWith('small')?createSmall:createModel")
old="const y=models[1].logits(s);z=Float32Array.from(x,(p,i)=>(1-v.beta)*p+v.beta*y[i]);a=v.gate==='fixed'?v.alpha:gate(x,y,v.gate)"
new="const y=models[1].logits(s),y2=models.length>2?models[2].logits(s):null;z=Float32Array.from(x,(p,i)=>(1-v.beta)*p+v.beta*(y2?(y[i]+y2[i])/2:y[i]));a=v.gate==='fixed'?v.alpha:gate(x,y,v.gate)"
assert old in s;s=s.replace(old,new);p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V35']={'sameV23CleanTextLabelsWeights':True,'smallIndependentSeeds':[52078,20261231],'noTeacherDistillation':True};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V35 fixed alternate small seeds assembled')
