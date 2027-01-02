import {units,potential,forward} from './teacher.mjs';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {createModel as decoder} from '../T407-verified-only-factor-design/teacher-decoder/runtime.mjs';
export function constrained(v,C){
 const n=v.length;if(C.length!==n+1||C[0]!==1||C[n]!==1||C.some(x=>![-1,0,1].includes(x)))throw Error('invalid constraint');
 const r=forward(v.map((x,i)=>x.map((z,k)=>((C[i]<0||C[i]===(k>>1))&&(C[i+1]<0||C[i+1]===(k&1)))?z:-Infinity)));
 if(!Number.isFinite(r.Z))throw Error('impossible mask');
 for(let i=1;i<n;i++)if(C[i]>=0&&r.logits[i-1]!== (C[i]?Infinity:-Infinity))throw Error('lock posterior');
 return r;
}
export function anchoredRun(I,J,text,abstain=false){
 const {legal,u}=units(text),iv=u.map(f=>potential(I,f)),jv=u.map(f=>potential(J,f)),il=forward(iv).logits,jl=forward(jv).logits;
 const n=u.length,C=Array(n+1).fill(-1);C[0]=C[n]=1;let anchors=0;
 const pos=[0,...legal.map(x=>x.t),text.length],cuts=[0,...il.flatMap((x,i)=>x>0?[i+1]:[]),n];
 if(!abstain)for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i];if(pos[b]-pos[a]<=3){anchors++;C[a]=C[b]=1;for(let k=a+1;k<b;k++){if(C[k]===1)throw Error('conflict');C[k]=0;}}}
 const al=abstain?il:constrained(jv,C).logits;
 if(!abstain&&C.slice(1,-1).every(x=>x<0)&&al.some((x,i)=>x!==jl[i]))throw Error('no-lock parity');
 const scores=[il,jl,al].map(a=>{const z=new Float64Array(text.length).fill(-Infinity);legal.forEach(({t},k)=>z[t]=a[k]);return z});
 return {scores,C,anchors,il,jl,al,legal,abstain};
}
function spans(tokens){let at=0;return tokens.flatMap(t=>{const s=at;at+=t.length;return t.trim()&&t.length<=3?[s+':'+at]:[]})}
export function predict(I,J,text){
 const abstain=/[.ฯ]/u.test(text),cache=new Map(),traces=[];
 // Run sequence is compared to actual Q callbacks in each arm independently.
 for(const r of runs(text))if(r.thai)traces.push({text:r.text,r:anchoredRun(I,J,r.text,abstain)});
 const outs=[0,1,2].map(a=>{let i=0;const model=decoder({threshold:0},t=>{const q=traces[i++];if(!q||q.text!==t)throw Error('native run mismatch');return q.r.scores[a]});const t=model.tokenize(text);if(i!==traces.length||t.join('')!==text)throw Error('native roundtrip');return t});
 const ps=new Set(spans(outs[2]));if(spans(outs[0]).some(s=>!ps.has(s)))throw Error('short span loss');
 if(abstain&&JSON.stringify(outs[0])!==JSON.stringify(outs[2]))throw Error('abstain parity');
 return {outs,traces,abstain,shortSpans:spans(outs[0]).length};
}
