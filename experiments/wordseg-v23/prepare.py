from pathlib import Path
import shutil,json,hashlib
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v10/work-widehash';N=D.parent/'wordseg-v16/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in B.iterdir():
 if f.is_file():shutil.copy2(f,W/f.name)
for d in ['lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for n in ['train.jsonl','dev.jsonl']:assert (N/'data'/n).read_bytes()==(W/'data'/n).read_bytes(),n
l=json.load(open(W/'data/lineage.json'));v=json.load(open(N/'data/lineage.json'))['V16'];m=v['multiplier']
p=W/'data/train.index.jsonl';q=p.with_suffix('.tmp')
with p.open() as f,q.open('w') as o:
 for line in f:
  r=json.loads(line);r['weight']*=m[r['source']];o.write(json.dumps(r,separators=(',',':'))+'\n')
q.replace(p)
l['V16']=v;l['V23']={'sourceBalancedWideHash':True,'sameTextLabelsAsV10AndV16':True};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
p=W/'freeze-v6.mjs';s=p.read_text().replace("'data/train.jsonl','data/dev.jsonl'","'data/train.jsonl','data/dev.jsonl','data/train.index.jsonl'");p.write_text(s)
print('V23 16k hash + source balanced weights')
