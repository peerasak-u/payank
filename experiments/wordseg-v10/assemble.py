"""Combine two independently useful clean-dev interventions: V8 original
multi-register data and V6 weak-label abstention. No benchmark score/error use.
"""
from pathlib import Path
import sys,json,hashlib,shutil
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v8/work';wide=sys.argv[1]=='widehash';W=D/('work-widehash' if wide else 'work');(W/'data').mkdir(parents=True,exist_ok=True)
base=json.load(open(B/'models/frozen.json'));assert base['sourceFiles']['data/train.jsonl']==hashlib.sha256((B/'data/train.jsonl').read_bytes()).hexdigest()
for name in ['train.py','prepare.mjs','features.mjs','runtime.mjs','model.mjs','variant.mjs','span.mjs','span_train.mjs','test.mjs','score.py','audit.py','pack.mjs','node-loader.mjs','dev_logits.py','calibrate.mjs','freeze-v6.mjs','predict-v6.mjs','benchmark-v6.sh']:shutil.copy2(B/name,W/name)
shutil.copytree(B/'payank',W/'payank',dirs_exist_ok=True)
C=D.parent/'wordseg-v6-clean'
shutil.copy2(C/'weak-mask.mjs',W/'weak-mask.mjs')
shutil.copytree(D.parent/'wordseg-v5-clean/lex',W/'lex',dirs_exist_ok=True)
p=W/'prepare.mjs';s=p.read_text()
s=s.replace("import fs from 'node:fs';","import fs from 'node:fs';import {uncertainCuts,WEAK} from './weak-mask.mjs';")
s=s.replace('auxcuts=0;','auxcuts=0,uncertain=0;')
s=s.replace('g=[0],mu=[0];',"g=[0],mu=[0],amb=name==='train'&&WEAK.has(r.source)?uncertainCuts(s,gold,run.start):new Set();")
s=s.replace('&&legal(s,i))?1:0;','&&legal(s,i)&&!amb.has(i))?1:0;if(i>=w.lo&&i<w.hi&&amb.has(i))uncertain++;')
s=s.replace("auxcuts,'aux labels')","auxcuts,'aux labels',uncertain,'abstained weak boundary positions')")
p.write_text(s)
if wide:
 p=W/'train.py';p.write_text(p.read_text().replace('nn.Embedding(8193,16','nn.Embedding(16385,16'))
 p=W/'features.mjs';p.write_text(p.read_text().replace('HASH_N=8193','HASH_N=16385').replace('hash(s)&8191','hash(s)&16383'))
for name in ['train.jsonl','dev.jsonl']:shutil.copy2(B/'data'/name,W/'data'/name)
lineage=json.load(open(B/'data/lineage.json'));lineage['V10']={'weakMask':True,'wideHash':wide,'note':'V8 independent original synthetic data and V6 lexical uncertainty abstention combined; no word labels changed; no benchmark use.'}
(W/'data/lineage.json').write_text(json.dumps(lineage,indent=2))
p=W/'freeze-v6.mjs';s=p.read_text().replace("for(const id of winner.parts)","for(const x of ['weak-mask.mjs','lex/metadata.json','lex/words.bloom','lex/lookup.mjs','lex/NOTICE'])if(!files.includes(x))files.push(x);\nfor(const id of winner.parts)");p.write_text(s)
print(json.dumps(lineage,indent=2))
