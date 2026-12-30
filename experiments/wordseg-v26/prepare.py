from pathlib import Path
import json,shutil
import numpy as np
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v23/work';M=D.parent/'wordseg-v9/work-cascade';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in M.iterdir():
 if f.is_file():shutil.copy2(f,W/f.name)
for d in ['payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
shutil.copytree(B/'lex',W/'lex',dirs_exist_ok=True);shutil.copy2(B/'weak-mask.mjs',W/'weak-mask.mjs')
shutil.copy2(B/'features.mjs',W/'features.mjs')
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
for split in ['train','dev']:
 p=B/'data'/(split+'.jsonl');q=M/'data'/(split+'.jsonl')
 with p.open() as a,q.open() as b:
  count=0
  for x,y in zip(a,b,strict=True):
   r=json.loads(x);s=json.loads(y)
   assert r['text']==s['text'] and r['tokens']==s['tokens'];count+=1
 print(split,'same words/text',count)
 shutil.copy2(q,W/'data'/q.name)
 # Same windows, source, offsets and center ranges. V23 source weight retained,
 # V9 lexical auxiliary per-row weight imported; intersect aux mask with legal mask.
 p=W/'data'/(split+'.index.jsonl');q=M/'data'/(split+'.index.jsonl');tmp=p.with_suffix('.tmp')
 with p.open() as a,q.open() as b,tmp.open('w') as out:
  for x,y in zip(a,b,strict=True):
   r=json.loads(x);s=json.loads(y)
   assert all(r[k]==s[k] for k in ['offset','length','pad','runId','start','lo','hi','source'])
   r['morphWeight']=s['morphWeight']*r['weight']/s['weight'] if split=='train' else s['morphWeight']
   out.write(json.dumps(r,separators=(',',':'))+'\n')
 tmp.replace(p)
 mask=np.fromfile(W/'data'/(split+'.mask.bin'),dtype=np.uint8);aux=np.fromfile(M/'data'/(split+'.morphmask.bin'),dtype=np.uint8);assert mask.size==aux.size
 (mask*aux).tofile(W/'data'/(split+'.morphmask.bin'));shutil.copy2(M/'data'/(split+'.morph.bin'),W/'data'/(split+'.morph.bin'))
 print(split,'active morphology positions',int((mask*aux).sum()))
p=W/'train.py';s=p.read_text();s=s.replace('nn.Embedding(8193,16','nn.Embedding(16385,16');p.write_text(s)
l=json.load(open(B/'data/lineage.json'));l['V26']={'sameTextWordLabels':True,'wideHash':True,'sourceBalanced':True,'auxMorphLineage':json.load(open(M/'data/lineage.json'))};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
p=W/'freeze-v6.mjs';s=p.read_text().replace("'data/train.jsonl','data/dev.jsonl'","'data/train.jsonl','data/dev.jsonl','data/train.index.jsonl','data/train.morph.bin','data/train.morphmask.bin'");p.write_text(s)
print('V26 wide source balance + structured morphology')
