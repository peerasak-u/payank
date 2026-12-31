import fs from'node:fs';import{createGrammar,unpackGrammar}from'./markov-runtime.mjs';import{sequences}from'./sequence.mjs';import{segment}from'../arena-t25-nodict-contrast/package/base/payank/dist/index.js';
const r=p=>JSON.parse(fs.readFileSync(p)),rows=fs.readFileSync('../quality-t23-refine/train.jsonl','utf8').trim().split('\n').map(JSON.parse),P=r('../arena-t26-lexical-dropout/partition-private.json'),targets=new Set(P.groups.map(g=>g.target));
const G=createGrammar(unpackGrammar(r('binary-wordness-packed.json'),fs.readFileSync('binary-wordness-packed.bin'))),O=createGrammar(r('origin-boundary-grammar.json'));
const TH=/^[ก-ฮะ-ฺเ-๎]+$/u,cache=new Map;
function s(w){let a=cache.get(w);if(a)return a;const q=sequences(w),u=G.scoreSequences(q,2),p=O.scoreSequences(q,2),len=q.map(x=>x.length+1),sum=z=>z.reduce((a,b,i)=>a+b*len[i],0)/4,origin=p.map(sum),max=Math.max(...origin);
 a={pos:sum(u[1]),ratio:sum(u[1])-sum(u[0]),origin:max+Math.log(origin.reduce((n,x)=>n+Math.exp(x-max),0)/origin.length),sy:q[3].length/3};cache.set(w,a);return a}
const out=[];
for(const fold of ['fit','held'])for(const i of P[fold]){
 const ts=rows[i].tokens;
 function add(w,k,y,focal){
  if(w.length<2||w.length>20||!TH.test(w))return;
  const S=segment(w,{lexicon:false,context:false});if(S.length<2||S.length>6)return;if(!S.some(x=>x.end===k&&k<w.length))return;
  const a=s(w),b=s(w.slice(0,k)),c=s(w.slice(k));
  out.push([fold,y,w.length,S.length,k,focal,a.pos-b.pos-c.pos,a.ratio-b.ratio-c.ratio,a.origin-b.origin-c.origin])
 }
 for(let j=0;j<ts.length;j++){
  const w=ts[j];if(TH.test(w)&&w.length<=20)for(const q of segment(w,{lexicon:false,context:false}))if(q.end<w.length)add(w,q.end,1,+targets.has(w));
  if(j+1<ts.length)add(w+ts[j+1],w.length,0,0)
 }
}
fs.writeFileSync(process.argv[2],out.map(JSON.stringify).join('\n')+'\n');console.log(JSON.stringify({rows:out.length,uniqueSpans:cache.size}));
