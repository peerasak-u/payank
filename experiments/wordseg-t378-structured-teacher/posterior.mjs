const b=n=>n<=2?0:n<=4?1:2;
const lse=(a,b)=>Math.max(a,b)+Math.log1p(Math.exp(-Math.abs(a-b)));
export function marginals(z,pos,len,theta){
 const n=z.length;if(!n)return new Float64Array(0);const a=new Float64Array(2*n),out=new Float64Array(n),w=theta.map(v=>v/2);
 const start=12+2*b(pos[0]),end=18+2*b(len-pos[n-1]);
 a[0]=w[start];a[1]=w[start+1]+z[0]/2;
 for(let i=1;i<n;i++){const d=4*b(pos[i]-pos[i-1]),j=2*i;
  a[j]=lse(a[j-2]+w[d],a[j-1]+w[d+2]);
  a[j+1]=z[i]/2+lse(a[j-2]+w[d+1],a[j-1]+w[d+3]);}
 let u=w[end],v=w[end+1],Z=lse(a[2*n-2]+u,a[2*n-1]+v);
 for(let i=n-1;i>=0;i--){
  out[i]=Math.exp(a[2*i+1]+v-Z);
  if(i){const d=4*b(pos[i]-pos[i-1]),x=lse(w[d]+u,w[d+1]+z[i]/2+v),y=lse(w[d+2]+u,w[d+3]+z[i]/2+v);u=x;v=y;}
 }
 return out;
}
