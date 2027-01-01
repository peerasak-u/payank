import fs from 'node:fs';import {createModel} from '../rebuild/packages/b20-6101-ep4/runtime.mjs';
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json'));
const seeds=[6101,7103],thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function m(k,s){let f='../T278-nested-distill-oof/weighted-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;return createModel(cfg,Int8Array.from(raw.subarray(8),i=>lev[i]))}
const models=seeds.map(s=>[0,1,2].map(k=>m(k,s))),C=seeds.map(()=>new Map());
function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at,at+t.length,t]);at+=t.length}return a}
for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 const g=spans(r.tokens),k=fold[i],groups=[['contextSource',r.contextSource||'(none)'],['reviewStatus',r.reviewStatus||'(none)'],['domain',r.domain||'(none)']];
 for(let s=0;s<seeds.length;s++){
  const tok=models[s][k].tokenize(r.text);if(tok.join('')!==r.text)throw Error('roundtrip');const p=spans(tok),ps=new Set(p.map(([a,b])=>a+':'+b)),tp=g.filter(([a,b])=>ps.has(a+':'+b)).length,long=g.filter(([a,b,t])=>t.length>=7&&thai.test(t)),lt=long.filter(([a,b])=>ps.has(a+':'+b)).length;
  for(const [key,v]of groups){let id=key+'|'+v;let a=C[s].get(id);if(!a)C[s].set(id,a=[0,0,0,0,0,0]);a[0]++;a[1]+=tp;a[2]+=g.length;a[3]+=p.length;a[4]+=lt;a[5]+=long.length;}
 }
}
const result=seeds.map((seed,s)=>({seed,groups:[...C[s]].filter(([k,a])=>a[0]>=30).map(([key,[n,tp,gold,pred,longTP,longGold]])=>({key,rows:n,tp,gold,pred,wordF1:2*tp/(pred+gold),longTP,longGold,longRecall:longGold?longTP/longGold:null})).sort((a,b)=>b.rows-a.rows)}));fs.writeFileSync('source-diagnostic-aggregate.json',JSON.stringify({scope:'Own-training strict grouped OOF baseline, descriptive by preexisting provenance metadata, groups n>=30; no tuning or source quality causation claim.',result},null,2)+'\n');console.log(result[0].groups.filter(x=>x.key.startsWith('contextSource')||x.key.startsWith('reviewStatus')).map(x=>[x.key,x.rows,(100*x.wordF1).toFixed(2),(100*x.longRecall).toFixed(2)]))
