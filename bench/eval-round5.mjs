// All references frozen before running this script. No grammar search.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {segment as current} from '../dist/index.js';
const base=(await import(pathToFileURL(resolve(process.argv[2])).href)).segment;
const external=JSON.parse(fs.readFileSync(process.argv[3]));
const syntheticRaw=fs.readFileSync(new URL('round5-shipping-200.json',import.meta.url));
const synthetic=JSON.parse(syntheticRaw);
const manifest=JSON.parse(fs.readFileSync(new URL('round5-news-manifest.json',import.meta.url)));
const hash=s=>createHash('sha256').update(s).digest('hex');
const norm=x=>x.normalize('NFC').replace(/\s+/gu,'');
const Thai=/[ก-ฮะ-ฺเ-ไๅ็-๎]/u;
if(synthetic.length!==200||external.length!==200||new Set([...synthetic,...external].map(r=>norm(r.text))).size!==400)throw Error('Unexpected unique row count');
for(let i=0;i<external.length;i++){
 const r=external[i],m=manifest.samples[i];
 if(r.id!==m.id||r.category!==m.category||hash(r.text)!==m.sha256)throw Error('External manifest mismatch '+r.id);
}
function boundaries(text,tokens){
 let pos=0;
 return new Set(tokens.map(t=>pos+=t.length).filter(p=>p<text.length&&Thai.test(text[p-1])&&Thai.test(text[p])));
}
function evaluate(r,fn){
 const s=fn(r.text),tokens=s.map(x=>x.text);
 const gold=boundaries(r.text,r.syllables),pred=boundaries(r.text,tokens);
 const extra=[...pred].filter(i=>!gold.has(i)),missing=[...gold].filter(i=>!pred.has(i));
 let off=0;const lossless=s.every(x=>{const ok=x.start===off&&x.text===r.text.slice(x.start,x.end);off=x.end;return ok})&&off===r.text.length;
 const unknown=s.filter(x=>x.kind==='unknown').length;
 const exact=extra.length+missing.length===0;
 let shifted=0;const used=new Set();
 for(const p of extra){const q=missing.find(x=>Math.abs(x-p)===1&&!used.has(x));if(q!==undefined){used.add(q);shifted++}}
 return {exact,recognizedExact:exact&&!unknown,lossless,unknown,tp:pred.size-extra.length,fp:extra.length,fn:missing.length,shifted,extra,missing,output:tokens.join('|')};
}
function aggregate(items,key){
 const a={records:items.length,chars:items.reduce((n,x)=>n+x.r.text.length,0),exact:0,recognizedExact:0,lossless:0,unknown:0,unknownRows:0,tp:0,fp:0,fn:0,shifted:0};
 for(const x of items){for(const k of ['exact','recognizedExact','lossless','unknown','tp','fp','fn','shifted'])a[k]+=Number(x[key][k]);a.unknownRows+=Number(x[key].unknown>0);}
 return {...a,exactRate:a.exact/a.records,precision:a.tp/(a.tp+a.fp),recall:a.tp/(a.tp+a.fn),f1:2*a.tp/(2*a.tp+a.fp+a.fn)};
}
function summarize(rows,includeText){
 const pairs=rows.map(r=>{
  if(r.syllables.join('')!==r.text)throw Error('Invalid reference '+r.id);
  return {r,base:evaluate(r,base),current:evaluate(r,current)};
 });
 const summary=items=>({baseline:aggregate(items,'base'),current:aggregate(items,'current'),fixed:items.filter(x=>!x.base.exact&&x.current.exact).length,regressed:items.filter(x=>x.base.exact&&!x.current.exact).length,changed:items.filter(x=>x.base.output!==x.current.output).length});
 const breakdown=Object.fromEntries([...new Set(rows.map(r=>r.category))].map(c=>[c,summary(pairs.filter(x=>x.r.category===c))]));
 const failures=pairs.filter(x=>!x.current.exact).map(({r,base,current})=>({id:r.id,category:r.category,...includeText?{text:r.text,expected:r.syllables.join('|'),actual:current.output,baseline:base.output}:{},extra:current.extra,missing:current.missing,unknown:current.unknown,shifted:current.shifted,baselineExact:base.exact}));
 const changes=pairs.filter(x=>x.base.output!==x.current.output).map(({r,base,current})=>({id:r.id,category:r.category,...includeText?{text:r.text,expected:r.syllables.join('|'),baseline:base.output,current:current.output}:{},baselineExact:base.exact,currentExact:current.exact,baselineErrors:base.fp+base.fn,currentErrors:current.fp+current.fn}));
 return {...summary(pairs),breakdown,failures,changes};
}
const shipping=summarize(synthetic,true),news=summarize(external,false);
// Timing only on the new shipping messages, interleaved and warmed up.
const times={baseline:[],current:[]};
for(let k=0;k<3;k++)for(const r of synthetic){base(r.text);current(r.text)}
for(let k=0;k<8;k++)for(const r of synthetic)for(const [n,fn] of (k%2?[['current',current],['baseline',base]]:[['baseline',base],['current',current]])){
 const t=performance.now();fn(r.text);times[n].push(performance.now()-t);
}
const timing=Object.fromEntries(Object.entries(times).map(([k,t])=>{t.sort((a,b)=>a-b);return [k,{samples:t.length,medianMs:t[Math.floor(t.length*.5)],p95Ms:t[Math.floor(t.length*.95)]}]}));
console.log(JSON.stringify({runtime:process.version,currentCommit:'75525632bcb53955eff0693114f08325de31b3e5',baselineCommit:'3e326ef4f9c2eaebedc11bd4e793e293f18422d5',shippingHash:hash(syntheticRaw),externalManifestHash:hash(fs.readFileSync(new URL('round5-news-manifest.json',import.meta.url))),shipping,news,timing},null,2));
