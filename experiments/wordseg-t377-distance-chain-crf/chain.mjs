export function chain377(z,w,threshold){
 const bucket=n=>n<=2?0:n<=4?1:2;
 const pos=new Int32Array(z.length),back=new Uint8Array(z.length);let n=0,prev=0,a=0,b=0;
 for(let p=1;p<z.length;p++){
  if(!Number.isFinite(z[p]))continue;
  const m=z[p]-threshold;pos[n]=p;
  if(n===0){let d=12+2*bucket(p);a=w[d];b=w[d+1]+m;}
  else{let d=4*bucket(p-prev),x=a+w[d],y=b+w[d+2],u=a+w[d+1],v=b+w[d+3];let c0=y>x,c1=v>u;back[n]=+c0+2*(+c1);a=c0?y:x;b=(c1?v:u)+m;}
  prev=p;n++;
 }
 if(!n)return z;
 let d=18+2*bucket(z.length-prev),state=+(b+w[d+1]>a+w[d]);
 for(let i=n-1;i>=0;i--){z[pos[i]]=threshold+(state?1:-1);if(i)state=(back[i]>>state)&1;}
 return z;
}
