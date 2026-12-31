// Payank grammar lattice: soft uncertainty over all legal syllable paths.
import {candidates,LEADING,ATTACHED_MARK,INITIAL_PAIR} from './package/base/payank/dist/phonology.js';
const logadd=(a,b)=>{if(a===-Infinity)return b;if(b===-Infinity)return a;const m=Math.max(a,b);return m+Math.log1p(Math.exp(-Math.abs(a-b)))};
function fallback(s,i){let e=i+1;if(LEADING.test(s[i]??'')&&e<s.length&&/[ก-ฮ]/u.test(s[e]))e++;while(e<s.length&&ATTACHED_MARK.test(s[e]))e++;return e}
function boundaryScore(text,c){
 const implicit=c.rule.startsWith('สระแฝง');let score=!implicit&&c.onset.length===2?.5:0;
 if(c.rule==='สระแฝง-ปิด'){if(/^[งญณฬ]$/u.test(c.onset))score--;if(!c.silent&&/^[ขฆฎฏฐฑฒณถธผฝฟภศษฬญ]$/u.test(c.coda??''))score--}
 if(!c.coda||c.coda.length!==1||c.silent)return score;
 const a=text[c.end]??'',b=text[c.end+1]??'';
 if(INITIAL_PAIR.test(c.coda+a)&&/[ะัิีึืุู็]/u.test(b))score--;
 if(!implicit&&/^[กดบงนมยวรล]$/u.test(c.coda)&&/[ก-ฮ]/u.test(a)&&/[ก-ฮ]/u.test(b)&&!INITIAL_PAIR.test(a+b))score+=.5;
 return score
}
export function lattice(s){
 const n=s.length,T=2,edges=Array.from({length:n},()=>[]),incoming=new Array(n+1).fill(0),cross=new Array(n+1).fill(0);
 for(let i=0;i<n;i++){
  const a=new Map([[fallback(s,i),-24]]);
  for(const c of candidates(s,i))a.set(c.end,Math.max(a.get(c.end)??-Infinity,c.score-6.5+boundaryScore(s,c)));
  for(const [end,v]of a){edges[i].push([end,v/T]);incoming[end]++;for(let j=i+1;j<end;j++)cross[j]++}
 }
 const fw=new Float64Array(n+1).fill(-Infinity),bw=new Float64Array(n+1).fill(-Infinity),vf=new Float64Array(n+1).fill(-Infinity),vb=new Float64Array(n+1).fill(-Infinity);
 fw[0]=vf[0]=0;bw[n]=vb[n]=0;
 for(let i=0;i<n;i++)for(const [j,v]of edges[i]){fw[j]=logadd(fw[j],fw[i]+v);vf[j]=Math.max(vf[j],vf[i]+v)}
 for(let i=n-1;i>=0;i--)for(const [j,v]of edges[i]){bw[i]=logadd(bw[i],bw[j]+v);vb[i]=Math.max(vb[i],vb[j]+v)}
 const f=Array.from({length:n+1},(_,i)=>{
  const lp=Math.max(-15,Math.min(0,fw[i]+bw[i]-fw[n])),margin=Math.max(-15,Math.min(0,vf[i]+vb[i]-vf[n]));
  return [Math.exp(lp),lp/15,margin/15,Math.min(8,incoming[i])/8,Math.min(8,edges[i]?.length??0)/8,Math.min(16,cross[i])/16]
 });
 return f.map((x,i)=>[...x,...(f[i-1]??[0,-1,-1,0,0,0]).slice(0,3),...(f[i+1]??[0,-1,-1,0,0,0]).slice(0,3)])
}
