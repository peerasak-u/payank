import fs from 'node:fs';import {createModel} from '../rebuild/packages/b20-6101-ep4/runtime.mjs';
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json'));
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;function spans(tokens){let at=0,a=[];for(const t of tokens){if(t.trim())a.push([at,at+t.length,t]);at+=t.length}return a}
function m(k,s){return ['../T278-nested-distill-oof/weighted','../T289-balanced-span-hardness/span','edge'].map(p=>{let f=p+'-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;const w=Int8Array.from(raw.subarray(8),i=>lev[i]);return createModel(cfg,w)})}
const seeds=[6101,7103],models=seeds.map(s=>[0,1,2].map(k=>m(k,s))),counts=seeds.map(()=>[0,1,2].map(()=>({bins:Array.from({length:5},()=>[0,0]),tp:0,fp:0,fn:0})));const bin=n=>n<=2?0:n<=4?1:n<=6?2:n<=12?3:4;
function cuts(tokens){let at=0,a=new Set();for(let i=0;i+1<tokens.length;i++){at+=tokens[i].length;a.add(at)}return a}
for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 const gold=spans(r.tokens).filter(([a,b,t])=>thai.test(t)), gc=cuts(r.tokens);
 for(let si=0;si<2;si++)for(let arm=0;arm<3;arm++){
  const tok=models[si][fold[i]][arm].tokenize(r.text),pc=cuts(tok),ps=new Set(spans(tok).map(([a,b])=>a+':'+b)),c=counts[si][arm];
  for(let g of gc)if(pc.has(g))c.tp++;else c.fn++;for(let p of pc)if(!gc.has(p))c.fp++;
  for(let [a,b,t] of gold){let q=c.bins[bin(t.length)];q[0]+=ps.has(a+':'+b);q[1]++}
 }
}
const result={seeds,arms:['T278','T289','T297'],lengthBins:['1-2','3-4','5-6','7-12','13+'],counts,recalls:counts.map(x=>x.map(c=>c.bins.map(([a,b])=>a/b)))};fs.writeFileSync('diagnostic-aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2))
