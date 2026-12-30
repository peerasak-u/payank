// No benchmark read. Calibrate one global boundary threshold and soft word-
// integrity weight on independent dev, select model by declared dev objective.
import fs from 'node:fs';import {createHash} from 'node:crypto';import {runs,legal} from './features.mjs';import {decodeRun} from './span.mjs';
const ids=process.argv.slice(2),M='models/',read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const dev=read('data/dev.jsonl'),rr=read('data/dev.runs.jsonl');let j=0,offset=0;const rows=[];
for(const r of dev)for(const a of runs(r.text))if(a.thai&&a.text.length>=2){const gold=rr[j++];if(gold.n!==a.text.length||gold.source!==r.source)throw Error('run mismatch');rows.push({...gold,text:a.text,offset});offset+=gold.n}
const zs=Object.fromEntries(ids.map(id=>{const b=fs.readFileSync(M+id+'-dev-logits.bin');if(b.byteLength!==offset*4)throw Error('bad logits');return [id,new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)]}));
const candidates=ids.map(id=>({id,parts:[id],alpha:0}));for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)for(const alpha of [.35,.5,.65])candidates.push({id:ids[i]+'-'+ids[j]+'-'+alpha,parts:[ids[i],ids[j]],alpha});
const tableBuf=fs.readFileSync(M+'span.bin'),table=new Int8Array(tableBuf.buffer,tableBuf.byteOffset,tableBuf.byteLength);
function metric(variant,threshold,lambda){const cnt={};for(const r of rows){const z=zs[variant.parts[0]].subarray(r.offset,r.offset+r.n),x=variant.parts.length===1?z:Float32Array.from(z,(v,i)=>(1-variant.alpha)*v+variant.alpha*zs[variant.parts[1]][r.offset+i]);
 let bounds=[0];if(lambda){let n=0;for(const t of decodeRun(r.text,x,table,{threshold,lambda})){n+=t.length;bounds.push(n)}}else{for(let k=1;k<r.n;k++)if(legal(r.text,k)&&x[k]>threshold)bounds.push(k);bounds.push(r.n)}
 const a=new Set(bounds.slice(1).map((b,i)=>bounds[i]+':'+b)),g=new Set(r.gold.slice(1).map((b,i)=>r.gold[i]+':'+b)),c=cnt[r.source]??=[0,0,0];for(const t of a)if(g.has(t))c[0]++;c[1]+=a.size;c[2]+=g.size;
 }
 const source=Object.fromEntries(Object.entries(cnt).map(([k,[tp,p,g]])=>[k,2*tp/(p+g)])),a=Object.entries(source).filter(([k])=>/^(authored|contrast|dual)/.test(k)).map(x=>x[1]),b=Object.entries(source).filter(([k])=>!/^(authored|contrast|dual)/.test(k)).map(x=>x[1]);
 return {f1:.5*a.reduce((p,q)=>p+q,0)/a.length+.5*b.reduce((p,q)=>p+q,0)/b.length,sources:source}
}
const all=[];for(const v of candidates){let plain=null,span=null;const lambdas=v.parts.length===1?[0,.25,.5,1]:[0];for(const lambda of lambdas)for(const threshold of [-.9,-.6,-.3,0,.3,.6,.9]){const r={...v,id:v.id+(lambda?'-span':''),threshold,lambda,...metric(v,threshold,lambda)};if(!lambda&&(!plain||r.f1>plain.f1))plain=r;if(lambda&&(!span||r.f1>span.f1))span=r}all.push(plain);if(span)all.push(span);console.log('DEV',JSON.stringify([plain,span]))}
all.sort((a,b)=>b.f1-a.f1);const group={};for(const r of all){const key=r.parts.join('+')+(r.lambda?'-span':'');if(!group[key])group[key]=r}
const results=Object.values(group);results.sort((a,b)=>b.f1-a.f1);
const file='models/calibration.json';fs.writeFileSync(file,JSON.stringify({selection:'independent dev; equal authored and natural families',all,variants:results,selected:results[0]},null,2));console.log('SELECTED',results[0]);
