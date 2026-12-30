import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {gzipSync} from 'node:zlib';import {pathToFileURL} from 'node:url';
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex'),c=JSON.parse(fs.readFileSync('models/v24-calibration.json')),v=c.selected;
const prior=JSON.parse(fs.readFileSync('../../wordseg-v21/work/models/frozen.json')).selection;

if(v.f1<=prior.f1+1e-8){console.log('V24 no improvement on independent full-text V13 dev',v.f1,prior.f1);fs.writeFileSync('models/no-promotion.json',JSON.stringify({reason:'No independent full-text dev gain',v,prior},null,2));process.exit(0)}
const dir='payload/'+v.id;fs.mkdirSync(dir,{recursive:true});
const files=['runtime.mjs','features.mjs','rules.mjs','gating.mjs','prior.mjs',...fs.readdirSync('payank/dist').filter(n=>n.endsWith('.js')).map(n=>'payank/dist/'+n),...['q4.mjs','runtime.mjs','config.json','stats.q4','base.q4','residual.q4','span.q4','base/runtime.mjs','base/v1-runtime.mjs'].map(n=>'hybrid-v3/'+n),'lex/lookup.mjs','lex/words.bloom','lex/metadata.json','lex/NOTICE'];
for(const f of files){const dst=path.join(dir,f);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(f,dst)}
fs.copyFileSync('models/prior.bin',dir+'/prior.bin');files.push('prior.bin');fs.copyFileSync('node-loader-v15.mjs',dir+'/node-loader.mjs');files.push('node-loader.mjs');fs.writeFileSync(dir+'/config.json',JSON.stringify(v));files.push('config.json');
for(const id of v.parts){const q=JSON.parse(fs.readFileSync('models/'+id+'.json'));delete q.dev;fs.writeFileSync(dir+'/'+id+'.json',JSON.stringify(q));fs.copyFileSync('models/'+id+'.bin',dir+'/'+id+'.bin');files.push(id+'.json',id+'.bin')}
const bytes=Buffer.concat(files.map(f=>fs.readFileSync(dir+'/'+f)));const size={id:v.id,rawBytes:bytes.length,gzipBytes:gzipSync(bytes).length,files};if(size.rawBytes>1000000)throw Error('raw limit');
const m=await import(pathToFileURL(path.resolve(dir,'node-loader.mjs'))),counts={};
function spans(tokens){let o=0,g=[];for(const t of tokens){for(const a of t.matchAll(/\S+/g))g.push((o+a.index)+':'+(o+a.index+a[0].length));o+=t.length;}return g}
for(const l of fs.readFileSync('data/dev.jsonl','utf8').trim().split('\n')){const r=JSON.parse(l),p=m.tokenize(r.text);if(p.join('')!==r.text)throw Error('lossless');const a=new Set(spans(p)),g=new Set(spans(r.tokens)),x=counts[r.source]??=[0,0,0];for(const t of a)if(g.has(t))x[0]++;x[1]+=a.size;x[2]+=g.size;}
const sources=Object.fromEntries(Object.entries(counts).map(([k,[t,p,g]])=>[k,2*t/(p+g)])),x=Object.entries(sources).filter(([k])=>/^(authored|contrast|dual)/.test(k)).map(z=>z[1]),y=Object.entries(sources).filter(([k])=>!/^(authored|contrast|dual)/.test(k)).map(z=>z[1]),f1=.5*x.reduce((a,b)=>a+b)/x.length+.5*y.reduce((a,b)=>a+b)/y.length;
if(Math.abs(f1-v.f1)>1e-12)throw Error('actual JS dev mismatch '+f1+' '+v.f1);
fs.copyFileSync('../../wordseg-v11/work/models/frozen.json','models/base-v11-frozen.json');fs.copyFileSync('../../wordseg-v21/work/models/frozen.json','models/base-v13-dev.json');
const frozenFiles=['data/train.jsonl','data/dev.jsonl','data/lineage.json','runtime.mjs','features.mjs','rules.mjs','gating.mjs','prior.mjs','train-prior.mjs','models/prior.bin','data/v16-lineage.json','train.py','calibrate.mjs','node-loader-v15.mjs','freeze.mjs','model.mjs','audit.py','score.py','models/v24-calibration.json','models/base-v11-frozen.json','models/base-v13-dev.json','models/v23-frozen.json','models/v21-frozen.json',...files.map(f=>dir+'/'+f)];
for(const id of v.parts)for(const ext of ['.bin','.json','-parity.json'])frozenFiles.push('models/'+id+ext);
fs.writeFileSync('models/frozen.json',JSON.stringify({frozenAt:new Date().toISOString(),selection:v,variants:[v],size,sourceFiles:Object.fromEntries(frozenFiles.map(f=>[f,sha(f)])),benchmark:'OpenThai2.0 pinned, independent full-text dev only'},null,2));console.log('V24 frozen with exact JS dev',f1,size.rawBytes,v.id)
