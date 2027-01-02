import fs from'node:fs';import crypto from'node:crypto';import {createModel} from'../T342-seed-soup/runtime-rounded/runtime.mjs';
import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import{graph as reference}from'../T393-adjacent-word-compatibility/head.mjs';
import{windows}from'./local.mjs';
const P='../rebuild/',R='../T393-adjacent-word-compatibility/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
if(!JSON.parse(fs.readFileSync(R+'oracle-aggregate.json')).allGatesPass)throw Error('source-only reconstruction not verified');
const pol=['6101','7103','rounded'],models=pol.map(tag=>[0,1,2].map(k=>{const b=fs.readFileSync(R+'source'+k+'-'+tag+'-dense-private.bin'),c=JSON.parse(fs.readFileSync(R+'source'+k+'-'+tag+'-config.json'));return createModel(c,new Int8Array(b.buffer,b.byteOffset,b.length))}));
const sha=s=>crypto.createHash('sha256').update(s).digest(),cert=roots.map(r=>sha('T398-cert:'+String(r))[0]%5===0);
const pools=pol.map(()=>[0,1,2].map(()=>({sumL:Array(8).fill(0),sumR:Array(8).fill(0),arcs:0,graphChecks:0,fitRows:0,fitRoots:new Set(),certRows:0,certRoots:new Set(),sample:[]})));
for(let i=0;i<rows.length;i++){
 const r=rows[i],k=fold[i];if(r.partition!=='train'||r.tokens.join('')!==r.text)throw Error('not train');
 if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 for(let f=0;f<3;f++)if(f!==k){
  const o=3-f-k;if(o===f||o===k)throw Error('outer leak');
  for(let pi=0;pi<pol.length;pi++){
   const q=pools[pi][o];if(cert[i]){q.certRows++;q.certRoots.add(roots[i]);continue}
   q.fitRows++;q.fitRoots.add(roots[i]);q.sample.push({i,f,h:sha('T398-speed:'+roots[i]+':'+i).toString('hex')});
   if(/[.ฯ]/u.test(r.text))continue;
   for(const rr of runs(r.text))if(rr.thai){
    const z=models[pi][f].boundary(rr.text),G=windows(z,rr.text,true),ref=reference(z,rr.text),fast=windows(z,rr.text,false);
    if(G.baseline.join(',')!==ref.baseline.join(','))throw Error('baseline');
    for(const W of G.windows){const a=W.nodes[0],b=W.nodes.at(-1),sig=es=>es.map(e=>[e.a,e.b,e.base,e.left,e.right]);
     if(JSON.stringify(sig(W.arcs))!==JSON.stringify(sig(ref.arcs.filter(e=>e.a>=a&&e.b<=b))))throw Error('reference arcs');
     q.graphChecks++;
     for(const e of W.arcs){q.arcs++;for(let j=0;j<8;j++){q.sumL[j]+=e.left[j];q.sumR[j]+=e.right[j]}}
    }
    if(G.windows.filter(W=>W.nontrivial).length!==fast.windows.length||fast.windows.some(W=>!W.nontrivial))throw Error('lazy skip parity');
   }
  }
 }
}
const out=[];
for(let pi=0;pi<pol.length;pi++)for(let o=0;o<3;o++){
 const q=pools[pi][o];if([...q.fitRoots].some(r=>q.certRoots.has(r))||!q.arcs||q.sample.length<100)throw Error('cert leak/support');
 const means={meanL:q.sumL.map(x=>Math.fround(x/q.arcs)),meanR:q.sumR.map(x=>Math.fround(x/q.arcs))},synthetic={weights:Array.from({length:64},(_,i)=>i%9===0?.125:-.03125),...means};
 const name=pol[pi]+'-outer'+o;fs.writeFileSync('synthetic-'+name+'-private.json',JSON.stringify(synthetic));
 fs.writeFileSync('means-'+name+'-private.json',JSON.stringify(means));
 q.sample.sort((a,b)=>a.h.localeCompare(b.h)||a.i-b.i);
 fs.writeFileSync('sample-'+name+'-private.json',JSON.stringify(q.sample.slice(0,100).map(({i,f})=>({i,f}))));
 out.push({policy:pol[pi],outer:o,fitRows:q.fitRows,fitRoots:q.fitRoots.size,certRows:q.certRows,certRoots:q.certRoots.size,arcs:q.arcs,graphChecks:q.graphChecks,fitCertDisjoint:true,sampleCount:100});
}
fs.writeFileSync('prepare-speed-aggregate.json',JSON.stringify({scope:'Strict train-source nonouter fit roots only means and exact T315-restricted graph parity; cert roots untouched except split counters. Fixed source-only T393 models. No labels scored; prefit benchmark sample frozen.',pools:out},null,2)+'\n');
console.log(out);
