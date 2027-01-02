import fs from 'node:fs';
import {load,units,forward,potential} from './teacher.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {createModel as decoder} from '../T407-verified-only-factor-design/teacher-decoder/runtime.mjs';
const ref=fs.readFileSync('../T342-seed-soup/runtime-rounded/runtime.mjs','utf8'),d=fs.readFileSync('../T407-verified-only-factor-design/teacher-decoder/runtime.mjs','utf8');
if(d!==ref.replace('let n=j(e,t);return{boundary:n.boundary','let n={boundary:t};return{boundary:n.boundary')||!fs.readFileSync('../T407-verified-only-factor-design/teacher-decoder/abbr-model.br').equals(fs.readFileSync('../T342-seed-soup/runtime-rounded/abbr-model.br')))throw Error('decoder receipt');
const ready=JSON.parse(fs.readFileSync('readiness-aggregate.json')),split=JSON.parse(fs.readFileSync('cert-split-private.json')),info=JSON.parse(fs.readFileSync('source-fit-rows-private.json')),roots=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json')),lines=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trimEnd().split('\n'),thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const teachers=[0,1,2].map(j=>['independent','joint'].map(a=>load(a+'-s'+j+'-ep2')));
const sourceFitRoots=split.map(s=>new Set(s.fit.map(i=>roots[i]))),certRoots=new Set(split.flatMap(s=>s.cert.map(i=>roots[i])));
const matrices=[0,1,2].map(j=>{let b=fs.readFileSync('source'+j+'-matrix-private.u32');return new Uint32Array(b.buffer,b.byteOffset,b.length/4)});
const marks=[0,1,2].map(j=>fs.readFileSync('source'+j+'-marks-private.u8'));
const sigmoid=x=>1/(1+Math.exp(-x)),soft=x=>sigmoid(Math.log(Math.min(1-1e-6,Math.max(1e-6,sigmoid(x)))/(1-Math.min(1-1e-6,Math.max(1e-6,sigmoid(x)))))/2);
function spans(ts){let off=0,map=new Map(),cuts=new Set([0]);for(const t of ts){let a=off;off+=t.length;map.set(a+':'+off,{a,b:off,text:t});cuts.add(off);}return {map,cuts}}
function runTrace(text,arm){let tr=[];for(const q of runs(text))if(q.thai){const {legal,u}=units(q.text),z=forward(u.map(f=>potential(arm,f))).logits,boundary=new Float64Array(q.text.length).fill(-Infinity);legal.forEach(({t},i)=>boundary[t]=z[i]);tr.push({q,legal,z,boundary})}let i=0;const model=decoder({threshold:0},t=>{const a=tr[i++];if(!a||a.q.text!==t)throw Error('run mismatch');return a.boundary});const tokens=model.tokenize(text);if(i!==tr.length||tokens.join('')!==text)throw Error('native roundtrip');return {tr,tokens}}
function select(r,arm){const G=spans(r.tokens),I=runTrace(r.text,arm[0]),J=runTrace(r.text,arm[1]),si=spans(I.tokens),sj=spans(J.tokens),mask=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])]),matrixAt=new Map(),markedAt=new Set();
 const eligible=new Map();let idx=0,nLong=0,nSpans=0;
 for(let n=0;n<I.tr.length;n++){const a=I.tr[n],b=J.tr[n];if(a.q.start!==b.q.start||a.q.end!==b.q.end||a.q.text!==b.q.text||JSON.stringify(a.legal)!==JSON.stringify(b.legal))throw Error('arm geometry');
  for(const {t} of features(a.q.text)){const at=a.q.start+t;if(!mask.has(at))matrixAt.set(at,idx++);}
  const legal=new Map(a.legal.map(({t},i)=>[a.q.start+t,i])),endpoints=new Set([a.q.start,a.q.end]);
  if(mask.size)continue;
  for(const [key,g] of G.map){if(!thai.test(g.text)||g.a<a.q.start||g.b>a.q.end||!si.map.has(key)||!sj.map.has(key))continue;
   let selected=[],ok=true;
   for(let at=g.a;at<=g.b;at++){
    const k=legal.get(at),y=at===g.a||at===g.b;
    if(k!==undefined){if((a.z[k]>0)!==y||(b.z[k]>0)!==y||G.cuts.has(at)!==y||!matrixAt.has(at)){ok=false;break}selected.push({at,y:+y,pI:soft(a.z[k]),pJ:soft(b.z[k])});}
    else if(y!==endpoints.has(at)||G.cuts.has(at)!==y){ok=false;break;}
   }
   if(!ok||!selected.length)continue;nSpans++;if(g.text.length>=7)nLong++;
   for(const x of selected){const prev=eligible.get(x.at);if(prev&&(prev.y!==x.y||prev.pI!==x.pI||prev.pJ!==x.pJ))throw Error('dedup');eligible.set(x.at,x);if(g.text.length>=7)markedAt.add(x.at);}
  }
 }
 return {eligible,matrixAt,markedAt,nSpans,nLong};
}
const allReports=[];
for(let k=0;k<3;k++){
 const complement=[0,1,2].filter(j=>j!==k),records=[],mat=[],wBase=[],rIndices=[];let sourceOffsets=[0,0,0],counts=[0,0],masses=[0,0];
 for(const {i,fold:j,count} of info){if(j===k)continue;const fit=complement.find(q=>q!==j);if(fit===undefined||sourceFitRoots[fit].has(roots[i])||certRoots.has(roots[i]))throw Error('OOF leak');
  const r=JSON.parse(lines[i]),selected=select(r,teachers[fit]);if(selected.matrixAt.size!==count)throw Error('matrix offset count');
  const offset=sourceOffsets[j];sourceOffsets[j]+=count;
  const M=matrices[j].slice(offset*43,(offset+count)*43);if(M.length!==count*43)throw Error('matrix slice');
  for(let z=0;z<count;z++){let y=M[z*43],w=1+.5*marks[j][offset+z];counts[y]++;masses[y]+=w;wBase.push(w);mat.push(...M.slice(z*43,(z+1)*43));records.push({y,root:roots[i],selected:false,long:false});}
  const base=records.length-count;
  for(const [at,x] of selected.eligible){let q=records[base+selected.matrixAt.get(at)];if(q.y!==x.y)throw Error('label parity');Object.assign(q,{selected:true,long:selected.markedAt.has(at),pI:x.pI,pJ:x.pJ});}
  rIndices.push({i,root:roots[i],count,nLong:selected.nLong,nSpans:selected.nSpans});
 }
 for(const j of complement)if(sourceOffsets[j]!==matrices[j].length/43)throw Error('source coverage');
 const weights=Float32Array.from(wBase.map((w,z)=>w*counts[records[z].y]/masses[records[z].y]));const D=[ [0,0],[0,0] ],n=[0,0],mr=[new Set(),new Set()];let selected=0;const rr=new Set();
 for(let z=0;z<records.length;z++){const x=records[z];if(!x.selected)continue;selected++;rr.add(x.root);n[x.y]++;mr[x.y].add(x.root);D[0][x.y]+=weights[z]*Math.abs(x.pI-x.y);D[1][x.y]+=weights[z]*Math.abs(x.pJ-x.y);}
 const factors=D.map(a=>a.map((v,c)=>Math.min(D[0][c],D[1][c])/v));if(factors.flat().some(x=>!Number.isFinite(x)||x<=0||x>1))throw Error('mass support');
 const hard=Float32Array.from(records.map(x=>x.y)),out=[hard.slice(),hard.slice()],res=[ [0,0],[0,0] ],diff=[0,0],dr=[new Set(),new Set()],diffr=new Set(),longdiffRoots=new Set();let totalDiff=0,longdiff=0;
 for(let z=0;z<records.length;z++){const x=records[z];if(!x.selected)continue;for(let m=0;m<2;m++){const p=m===0?x.pI:x.pJ;out[m][z]=x.y+.2*factors[m][x.y]*(p-x.y);if((out[m][z]>.5)!==Boolean(x.y)||Math.abs(out[m][z]-x.y)>.1000001)throw Error('soft sign');res[m][x.y]+=weights[z]*Math.abs(out[m][z]-x.y);}if(Math.abs(out[0][z]-out[1][z])>=.01){diff[x.y]++;dr[x.y].add(x.root);diffr.add(x.root);totalDiff++;}if(x.long&&out[0][z]!==out[1][z]){longdiff++;longdiffRoots.add(x.root)}}
 const longCount=rIndices.reduce((n,x)=>n+x.nLong,0),longRoots=new Set(rIndices.filter(x=>x.nLong).map(x=>x.root)).size,relativeResidual=[0,1].map(c=>Math.abs(res[0][c]-res[1][c])/Math.max(res[0][c],res[1][c]));
 const gate=selected>=1000&&rr.size>=300&&n.every(x=>x>=200)&&mr.every(x=>x.size>=100)&&longCount>=100&&longRoots>=50&&D.flat().every(x=>x>0)&&totalDiff>=500&&diffr.size>=200&&diff.every(x=>x>=100)&&dr.every(x=>x.size>=50)&&longdiff>=100&&longdiffRoots.size>=50&&relativeResidual.every(x=>x<=1e-6);
 const report={outer:k,positions:records.length,selected,roots:rr.size,classes:n,classRoots:mr.map(x=>x.size),longEligibleSpans:longCount,longRoots,softMass:D,shrink:factors,realizedMass:res,relativeResidual,totalDiff,diffRoots:diffr.size,diffClasses:diff,diffClassRoots:dr.map(x=>x.size),longDiff:longdiff,longDiffRoots:longdiffRoots.size,pass:gate};
 allReports.push(report);console.log(JSON.stringify(report));
 const put=(suffix,array)=>fs.writeFileSync('outer'+k+'-'+suffix,Buffer.from(array.buffer),{flag:'wx'});
 put('matrix-private.u32',new Uint32Array(mat));put('weight-private.f32',weights);put('D-private.f32',hard);put('I-private.f32',out[0]);put('J-private.f32',out[1]);put('select-private.u8',Uint8Array.from(records.map(x=>+x.selected)));
}
fs.writeFileSync('selection-aggregate.json',JSON.stringify({pass:allReports.every(x=>x.pass),outer:allReports,matchedMask:true,certRowsParsed:0},null,2)+'\n',{flag:'wx'});
