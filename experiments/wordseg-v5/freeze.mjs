import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {pack} from './pack.mjs';
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex'),c=JSON.parse(fs.readFileSync('models/calibration.json'));
const hc=JSON.parse(fs.readFileSync('models/hybrid-calibration.json'));c.variants.push(...hc.variants.map(v=>({...v,kind:'hybrid',lambda:0})));
if(fs.existsSync('lex/words.bloom')&&!fs.existsSync('models/lex-calibration.json'))execFileSync(process.execPath,['hybrid_lex_dev.mjs'],{stdio:'inherit'});
const hasLex=fs.existsSync('models/lex-calibration.json');if(hasLex)c.variants.push(...JSON.parse(fs.readFileSync('models/lex-calibration.json')).variants.map(v=>({...v,kind:'hybrid',lambda:0})));
c.variants.sort((a,b)=>b.f1-a.f1);
const sizes=new Map(),skip=[];function feasible(v){if(sizes.has(v.id))return true;try{sizes.set(v.id,pack(v,'payload/'+v.id));return true}catch(e){if(!String(e).includes('over 1 MB raw'))throw e;skip.push(v.id);return false}}
c.selected=c.variants.find(feasible);if(!c.selected)throw Error('no candidate under size cap');
// Include dev-selected winner plus fixed planned controls. Select all only on dev and size, not test.
const chosen=new Map([[c.selected.id,c.selected]]);for(const v of c.variants.filter(v=>!v.kind&&v.parts.length===1&&!v.lambda))if(feasible(v))chosen.set(v.id,v);
for(const choose of [v=>v.lambda>0,v=>!v.kind&&v.parts.length>1,v=>v.id==='q4-v3',v=>v.kind==='hybrid'&&!v.lexWeight&&v.parts.length,v=>v.lexWeight]){const v=c.variants.find(v=>choose(v)&&feasible(v));if(v)chosen.set(v.id,v)}
c.variants=[...chosen.values()];
const sourceFiles={};for(const p of ['score.py','bench_decode.mjs','bench_infer.py','bench_features.mjs','replay-selected.mjs','repro-benchmark.sh','data/train.jsonl','data/dev.jsonl','data/lineage.json','data/source-wiki-new.json','data/dual-train.jsonl','data/dual-dev.jsonl','data.mjs','dual.py','fetch_new.py','features.mjs','runtime.mjs','variant.mjs','node-loader.mjs','pack.mjs','span.mjs','span_train.mjs','train.py','prepare.mjs','calibrate.mjs','models/calibration.json','models/hybrid-calibration.json','models/span.bin','hybrid_dev.mjs','hybrid-v3/q4.mjs','hybrid-v3/runtime.mjs','hybrid-v3/base/runtime.mjs','hybrid-v3/base/v1-runtime.mjs','hybrid-v3/config.json','hybrid-v3/stats.q4','hybrid-v3/base.q4','hybrid-v3/residual.q4','hybrid-v3/span.q4'])sourceFiles[p]=sha(p);
if(hasLex)for(const p of ['lex/build.py','lex/lookup.mjs','lex/words.bloom','lex/metadata.json','lex/NOTICE','hybrid_lex_dev.mjs','models/lex-calibration.json'])sourceFiles[p]=sha(p);
for(const id of new Set(c.variants.flatMap(v=>v.parts)))for(const f of [id+'.bin',id+'.json',id+'-training.json',id+'-parity.json'])sourceFiles['models/'+f]=sha('models/'+f);
fs.writeFileSync('models/sizes.json',JSON.stringify(c.variants.map(v=>sizes.get(v.id)),null,2));sourceFiles['models/sizes.json']=sha('models/sizes.json');
fs.writeFileSync('models/frozen.json',JSON.stringify({frozenAt:new Date().toISOString(),selection:c.selected,variants:c.variants,overRawLimit:skip,sourceFiles,benchmark:'OpenThai2.0-WordSeg-Benchmark pinned 08fb0d91d870da6ed3acb7bf2a5f676e88697ea0; no benchmark file used before freeze'},null,2));console.log('frozen',c.selected)
