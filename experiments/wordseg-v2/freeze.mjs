import fs from 'node:fs';import {createHash} from 'node:crypto';
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const dev=JSON.parse(fs.readFileSync('models/results-dev.json','utf8'));
if(!dev.span||!dev.structured)throw Error('span training not finished');
if(sha('data/sealed.jsonl')!=='07e6022168a58647de60a17087ac53073a4be8a40ffc92779678a5e9161d6c26')throw Error('pre-fit sealed diagnostic changed');
const files=['freeze.mjs','repro-benchmark.sh','model.mjs','predict.mjs','score.py','evaluate.mjs','demo.mjs','test.mjs','pack.mjs','inference.mjs','node-loader.mjs','runtime.mjs','v1-runtime.mjs','prep.mjs','train.mjs','structured.mjs','create_data.py','fetch_wiki.py','seal.py','data/dev-manual.txt','data/sealed.jsonl','models/results-dev.json','models/stats.bin','models/v1-grammar-32.bin','models/span128.bin','models/structured128.bin',...dev.results.map(x=>'models/'+x.id+'.bin'),...fs.readdirSync('payank/dist').filter(n=>n.endsWith('.js')).map(n=>'payank/dist/'+n)];
const trainFiles=['data/train-v1.jsonl','data/train-new.jsonl','data/dev-v1.jsonl','data/dev-new.jsonl','data/wiki.jsonl','data/wiki-pseudo.jsonl','data/wiki-source.json'];
const frozen={version:2,protocol:'All candidates and selection frozen using original dev only. No benchmark data or sealed challenge labels loaded by training, selection, or statistics. Evaluate the fixed four boundary models, two span models and baselines. The wiki source is independent; overlap is audited post-freeze.',node:process.version,development:dev,files:Object.fromEntries(files.map(f=>[f,sha(f)])),trainFiles:Object.fromEntries(trainFiles.map(f=>[f,sha(f)]))};
fs.writeFileSync('models/frozen.json',JSON.stringify(frozen,null,2));console.log('frozen',dev.selected,sha('models/frozen.json'));
