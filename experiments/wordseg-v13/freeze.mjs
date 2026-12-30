import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex'),read=p=>JSON.parse(fs.readFileSync(p));
const report=read('study-results.json'),v=report.selected,base=read(v.dir+'/models/frozen.json'),id='fulltext-v13-'+v.name+'-'+v.rule.name+(v.rule.abbr?'-abbr':'');
const dir=path.resolve('work'),payload=path.join(dir,'payload',id),orig=v.dir+'/payload/'+base.selection.id;
if(fs.existsSync(dir+'/models/frozen.json'))throw Error('already frozen');
fs.mkdirSync(payload,{recursive:true});fs.mkdirSync(dir+'/data',{recursive:true});fs.mkdirSync(dir+'/models',{recursive:true});
for(const p of base.size.files){const target=payload+'/'+p;fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(orig+'/'+p,target);}
fs.renameSync(payload+'/node-loader.mjs',payload+'/base-loader.mjs');fs.copyFileSync('rules.mjs',payload+'/rules.mjs');
fs.writeFileSync(payload+'/node-loader.mjs',`import {runs} from './features.mjs';import {tokenize as base} from './base-loader.mjs';import {other,post} from './rules.mjs';
const rule=${JSON.stringify(v.rule)};export function tokenize(text){return post(runs(text).flatMap(r=>r.thai?base(r.text):other(r.text,rule)),rule)}
export function segment(text){let end=0;return tokenize(text).map(text=>{const start=end;end+=text.length;return {text,start,end}})}
`);
const files=base.size.files.map(p=>p==='node-loader.mjs'?'base-loader.mjs':p).concat('rules.mjs','node-loader.mjs');
const rawBytes=files.reduce((n,p)=>n+fs.statSync(payload+'/'+p).size,0);
if(rawBytes>1e6)throw Error('raw limit');
for(const f of ['train.jsonl','dev.jsonl','lineage.json'])fs.copyFileSync(v.dir+'/data/'+f,dir+'/data/'+f);
for(const f of ['audit.py','score.py'])fs.copyFileSync(v.dir+'/'+f,dir+'/'+f);
for(const f of ['rules.mjs','study.mjs','study-results.json','freeze.mjs'])fs.copyFileSync(f,dir+'/'+f);
fs.copyFileSync(v.dir+'/models/frozen.json',dir+'/models/base-frozen.json');
fs.writeFileSync(dir+'/model.mjs',`import fs from 'node:fs';import {createHash} from 'node:crypto';export function verify(){const f=JSON.parse(fs.readFileSync(new URL('models/frozen.json',import.meta.url)));for(const [p,h] of Object.entries(f.sourceFiles)){if(createHash('sha256').update(fs.readFileSync(new URL(p,import.meta.url))).digest('hex')!==h)throw Error('frozen hash mismatch '+p)}return f}\n`);
const model=await import(pathToFileURL(payload+'/node-loader.mjs'));const c={};let rows=0;
function spans(tokens){let o=0,g=[];for(const t of tokens){for(const a of t.matchAll(/\S+/g))g.push((o+a.index)+':'+(o+a.index+a[0].length));o+=t.length;}return g;}
for(const l of fs.readFileSync(dir+'/data/dev.jsonl','utf8').trim().split('\n')){const r=JSON.parse(l),p=model.tokenize(r.text);if(p.join('')!==r.text)throw Error('lossless');const g=new Set(spans(r.tokens)),a=new Set(spans(p)),v=c[r.source]??=[0,0,0];for(const t of a)if(g.has(t))v[0]++;v[1]+=a.size;v[2]+=g.size;rows++}
const sources=Object.fromEntries(Object.entries(c).map(([k,[t,p,g]])=>[k,2*t/(p+g)])),x=Object.entries(sources).filter(([k])=>/^(authored|contrast|dual)/.test(k)).map(z=>z[1]),y=Object.entries(sources).filter(([k])=>!/^(authored|contrast|dual)/.test(k)).map(z=>z[1]),f1=.5*x.reduce((a,b)=>a+b)/x.length+.5*y.reduce((a,b)=>a+b)/y.length;
if(Math.abs(f1-v.f1)>1e-12)throw Error('dev replay discrepancy');
const selection={id,f1,source:v.name,rule:v.rule,devRows:rows,sources};
const sourceFiles=['data/train.jsonl','data/dev.jsonl','data/lineage.json','rules.mjs','study.mjs','study-results.json','freeze.mjs','audit.py','score.py','model.mjs','models/base-frozen.json',...files.map(p=>'payload/'+id+'/'+p)];
const freeze={frozenAt:new Date().toISOString(),selection,variants:[selection],size:{id,rawBytes,files},sourceFiles:Object.fromEntries(sourceFiles.map(p=>[p,sha(dir+'/'+p)])),benchmark:'OpenThai2.0-WordSeg-Benchmark pinned 08fb0d91d870da6ed3acb7bf2a5f676e88697ea0'};
fs.writeFileSync(dir+'/models/frozen.json',JSON.stringify(freeze,null,2));console.log('V13 frozen and actual JS dev score verified',selection,rawBytes);
