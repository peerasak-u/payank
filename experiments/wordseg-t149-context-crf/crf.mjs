// Compact first-order legal-boundary CRF. Quantized residuals in 1/16 logit units.
// Unary bins = sign/magnitude of original margin x gap from preceding legal point.
// Transition bins = gap x pair-margin signs x same-grammar-syllable bit.
// Each pair stores only interaction (cut*cut); 2 independent main effects
// are supplied by unary terms, avoiding redundant four-entry tables.
export const Q=16,NU=18,NT=24,SIZE=NU+NT;
function coarse(d){return d===1?0:d===2?1:2}
function magnitude(v){return v< -2?0:v< -0.5?1:v<=0?2:v<=0.5?3:v<=2?4:5}
export function context(z,t,sy){
 const p=[],u=[],k=[];let last=0,prevM=0,j=0;
 for(let i=1;i<z.length;i++)if(Number.isFinite(z[i])){
  while(j+1<sy.length&&sy[j].end<=i)j++;
  const m=z[i]-t,g=coarse(i-last);
  p.push(i);u.push(g*6+magnitude(m));
  k.push((g*4+((prevM>0?2:0)+(m>0?1:0)))*2+(j<sy.length&&last>=sy[j].start?1:0));
  last=i;prevM=m;
 }
 return {p,u,k}
}
export function decode(z,t,sy,weights){
 if(weights.length!==SIZE)throw Error('CRF size');
 const {p,u,k}=context(z,t,sy),n=p.length,back=new Uint8Array(n),out=[];
 if(!n)return out;
 let a=0,b=z[p[0]]-t+weights[u[0]]/Q;
 for(let i=1;i<n;i++){
  const e=z[p[i]]-t+weights[u[i]]/Q,c=weights[NU+k[i]]/Q;
  const from0=a,from1=b;
  if(from1>from0)back[i]|=1;
  if(from1+c>from0)back[i]|=2;
  a=Math.max(from0,from1);
  b=Math.max(from0,from1+c)+e;
 }
 let state=b>a?1:0;
 for(let i=n-1;i>=0;i--){
  if(state)out.push(p[i]);
  if(i)state=(back[i]>>state)&1;
 }
 return out.reverse()
}
