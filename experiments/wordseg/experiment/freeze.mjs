import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {segmentWords,tokenize} from './runtime.mjs';
const meta=JSON.parse(fs.readFileSync('models/results-dev.json'));
if(meta.length!==12)throw Error('need all 12 trials before freezing');
const hash=x=>createHash('sha256').update(x).digest('hex');
const best=meta.reduce((a,b)=>a.f1>=b.f1?a:b);
const ids=[...new Set([...meta.filter(x=>x.bytes===32768).map(x=>x.id),best.id])];
const manifest={experiment:'synthetic-v1',protocol:'32 KiB matched ablation + highest dev word F1; all models frozen before reading benchmark data; no refitting on test',trainHash:hash(fs.readFileSync('train.jsonl')),devHash:hash(fs.readFileSync('dev.jsonl')),generatorHash:hash(fs.readFileSync('generate.py')),trainerHash:hash(fs.readFileSync('train.mjs')),runtimeHash:hash(fs.readFileSync('runtime.mjs')),lexHash:hash(fs.readFileSync('models/lex.json')),payankFiles:Object.fromEntries(fs.readdirSync('../repo/dist').filter(x=>x.endsWith('.js')).sort().map(x=>[x,hash(fs.readFileSync('../repo/dist/'+x))])),best:best.id,ids,trials:meta};
for(const x of meta){const b=fs.readFileSync('models/'+x.id+'.bin');if(hash(b)!==x.sha256)throw Error('model mismatch');}
fs.writeFileSync('models/frozen.json',JSON.stringify(manifest,null,2));
const sizeParts=[fs.readFileSync('runtime.mjs'),...fs.readdirSync('../repo/dist').filter(x=>x.endsWith('.js')).map(x=>fs.readFileSync('../repo/dist/'+x))];
const lex=new Set(JSON.parse(fs.readFileSync('models/lex.json')));
const stats=[];
for(const id of ids){
 const m=meta.find(x=>x.id===id),b=fs.readFileSync('models/'+id+'.bin'),w=new Int8Array(b.buffer,b.byteOffset,b.length);
 const options=m.mode==='lex'?lex:null;
 const samples=['','ภาษาไทย','📦 ส่ง 12/34 🧑‍🍳','test\nไทย ๙๘๗','\u0e48\u0e49','ยังไม่เข้าใจภาษาอังกฤษ','ขอให้ลูกค้าทดลองใช้งานได้เลย'];
 for(const s of samples){let prev=0;const ss=segmentWords(s,w,m.mode,m.threshold,options);if(ss.map(x=>x.text).join('')!==s)throw Error('lossless');for(const x of ss){if(x.start!==prev||x.end!==x.start+x.text.length)throw Error('offset');prev=x.end}}
 const l=m.mode==='lex'?[fs.readFileSync('models/lex.json')]:[];
 const blob=Buffer.concat([...sizeParts,b,...l,Buffer.from(JSON.stringify({mode:m.mode,threshold:m.threshold}))]);
 const text='พรุ่งนี้ต้องฝากของไว้หน้าบ้านแล้วโทรหาลูกค้าก่อนส่งด้วยนะ'.repeat(10).slice(0,500);
 for(let i=0;i<20;i++)tokenize(text,w,m.mode,m.threshold,options);
 const times=[];for(let i=0;i<100;i++){const t=performance.now();tokenize(text,w,m.mode,m.threshold,options);times.push(performance.now()-t)}times.sort((a,b)=>a-b);
 stats.push({id,artifactBytes:blob.length,concatenatedGzipBytes:gzipSync(blob).length,medianMs:times[49],p95Ms:times[94],len:text.length});
}
fs.writeFileSync('models/runtime-stats.json',JSON.stringify(stats,null,2));console.log(JSON.stringify({best:manifest.best,ids,stats},null,2));
