"""Keep V5 dev exactly fixed; add independent lexical train, no benchmark read."""
from pathlib import Path
import json,hashlib,shutil,sys,subprocess
D=Path(__file__).resolve().parent; V5=D.parent/'wordseg-v5-clean'; wide='widehash' in sys.argv; masked='maskweak' in sys.argv; hier='hier' in sys.argv; spanloss='spanloss' in sys.argv; W=D/('work-widehash' if wide else 'work-maskweak' if masked else 'work-hier' if hier else 'work-spanloss' if spanloss else 'work'); (W/'data').mkdir(parents=True,exist_ok=True)
for name in ['train.py','prepare.mjs','features.mjs','runtime.mjs','model.mjs','variant.mjs','span.mjs','span_train.mjs','test.mjs','score.py','audit.py','pack.mjs','node-loader.mjs','dev_logits.py','calibrate.mjs']:
 shutil.copy2(V5/name,W/name)
if wide:
 p=W/'train.py';p.write_text(p.read_text().replace('nn.Embedding(8193,16','nn.Embedding(16385,16'))
 p=W/'features.mjs';p.write_text(p.read_text().replace('HASH_N=8193','HASH_N=16385').replace('hash(s)&8191','hash(s)&16383'))
if masked:
 shutil.copytree(V5/'lex',W/'lex',dirs_exist_ok=True)
 shutil.copy2(D/'weak-mask.mjs',W/'weak-mask.mjs')
 p=W/'prepare.mjs';txt=p.read_text()
 txt=txt.replace("import fs from 'node:fs';", "import fs from 'node:fs';import {uncertainCuts,WEAK} from './weak-mask.mjs';")
 txt=txt.replace('auxcuts=0;','auxcuts=0,uncertain=0;')
 txt=txt.replace('g=[0],mu=[0];',"g=[0],mu=[0],amb=name==='train'&&WEAK.has(r.source)?uncertainCuts(s,gold,run.start):new Set();")
 txt=txt.replace('&&legal(s,i))?1:0;','&&legal(s,i)&&!amb.has(i))?1:0;if(i>=w.lo&&i<w.hi&&amb.has(i))uncertain++;')
 txt=txt.replace("auxcuts,'aux labels')","auxcuts,'aux labels',uncertain,'abstained weak boundary positions')")
 p.write_text(txt)
if hier:subprocess.check_call([sys.executable,str(D/'hierarchy.py'),str(W)])
if spanloss:subprocess.check_call([sys.executable,str(D/'spanloss.py'),str(W)])
shutil.copytree(V5/'payank',W/'payank',dirs_exist_ok=True)
dev=V5/'data/dev.jsonl'; train=V5/'data/train.jsonl'; extra=D/'data/lexical-train.jsonl'
diag=D/'data/lexical-diagnostic.jsonl'; out=W/'data/train.jsonl'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):
 for l in p.open():yield json.loads(l)
seen={r['text'] for r in read(dev)}
# Keep the diagnostic rows disjoint, but do not change the V5 dev objective.
seen.update(r['text'] for r in read(diag))
counts={};chars=0
with out.open('w') as f:
 for p in (train,extra):
  for r in read(p):
   if r['text'] in seen:continue
   assert ''.join(r['tokens'])==r['text']
   seen.add(r['text']);counts[r['source']]=counts.get(r['source'],0)+1;chars+=len(r['text'])
   f.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n')
shutil.copy2(dev,W/'data/dev.jsonl')
lineage={'v5TrainSha256':sha(train),'v5DevSha256':sha(dev),'lexicalTrainSha256':sha(extra),'diagnosticSha256':sha(diag),'trainSha256':sha(out),'devSha256':sha(W/'data/dev.jsonl'),'sourceCounts':counts,'chars':chars,'lexical':json.loads((D/'data/lexical-lineage.json').read_text()),'wideHash':wide,'maskWeak':masked,'hierarchy':hier,'wordSpanLoss':spanloss,'note':'V5 dev unchanged; original lexical templates approximate labels. No benchmark data used.'}
(W/'data/lineage.json').write_text(json.dumps(lineage,indent=2))
print(json.dumps(lineage,indent=2))
# Hierarchical variant has exactly the same serialized features; reuse only
# after matching both corpus snapshots and feature/preparation code.
if hier or spanloss:
 base=D/'work'; bd=base/'data'; wd=W/'data'
 if (bd/'prepared.ok').exists() and all(sha(bd/f)==sha(wd/f) for f in ('train.jsonl','dev.jsonl')) and all(sha(base/f)==sha(W/f) for f in ('features.mjs','prepare.mjs')):
  for split in ['train','dev']:
   for ext in ['x.bin','y.bin','index.jsonl','runs.jsonl','mask.bin','morph.bin','morphmask.bin']:
    shutil.copy2(bd/f'{split}.{ext}',wd/f'{split}.{ext}')
  (wd/'prepared.ok').touch()
  print('Verified identical V6 feature snapshot; copied to isolated hierarchy work directory.')
