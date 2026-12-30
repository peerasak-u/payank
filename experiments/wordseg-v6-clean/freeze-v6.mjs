import fs from 'node:fs';import {createHash} from 'node:crypto';import {pack} from './pack.mjs';
const c=JSON.parse(fs.readFileSync('models/calibration.json')),sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
let winner=null,size=null;for(const v of c.variants){try{size=pack(v,'payload/'+v.id);winner=v;break}catch(e){if(!String(e).includes('over 1 MB raw'))throw e}}
if(!winner)throw Error('no candidate within budget');
const files=['data/train.jsonl','data/dev.jsonl','data/lineage.json','train.py','prepare.mjs','features.mjs','runtime.mjs','variant.mjs','span.mjs','span_train.mjs','pack.mjs','node-loader.mjs','dev_logits.py','calibrate.mjs','models/calibration.json','models/span.bin','audit.py','score.py','freeze-v6.mjs','predict-v6.mjs','benchmark-v6.sh'];
if(fs.existsSync('data/bigspan-lineage.json'))files.push('data/bigspan-lineage.json');
if(fs.existsSync('weak-mask.mjs'))files.push('weak-mask.mjs','lex/metadata.json','lex/words.bloom','lex/lookup.mjs','lex/NOTICE');
for(const id of winner.parts)for(const file of [id+'.bin',id+'.json',id+'-training.json',id+'-parity.json'])files.push('models/'+file);
fs.writeFileSync('models/sizes.json',JSON.stringify([size],null,2));files.push('models/sizes.json');
fs.writeFileSync('models/frozen.json',JSON.stringify({frozenAt:new Date().toISOString(),selection:winner,variants:[winner],size,sourceFiles:Object.fromEntries(files.map(p=>[p,sha(p)])),benchmark:'OpenThai2.0-WordSeg-Benchmark pinned 08fb0d91d870da6ed3acb7bf2a5f676e88697ea0'},null,2));
console.log('V6 frozen',winner,size.rawBytes)
