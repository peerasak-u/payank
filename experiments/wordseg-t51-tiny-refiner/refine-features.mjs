// Spelling- and score-only features for a tiny stacked residual. No lexical table or exact word identity.
export const N=49;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),norm=x=>Number.isFinite(x)?clamp(x/6,-1,1):-1;
function cls(c){if(!c)return 0;const k=c.charCodeAt(0);if(k>=0xe01&&k<=0xe2e)return /^[กจฎฏดตบปอ]$/u.test(c)?1:/^[ขฉฐถผฝศษสห]$/u.test(c)?2:3;if(k>=0xe40&&k<=0xe44)return 4;if(/^[ะาำๅ]$/u.test(c))return 5;if(/^[ัิีึืฺุู]$/u.test(c))return 6;if(/^[่้๊๋]$/u.test(c))return 7;return 8}
export function geometry(text,z,sy){const n=text.length,left=new Int16Array(n),right=new Int16Array(n),owner=new Int16Array(n);let last=0;for(let t=0;t<n;t++){left[t]=Math.min(24,t-last);if(z[t]>0)last=t}last=n;for(let t=n-1;t>=0;t--){right[t]=Math.min(24,last-t);if(z[t]>0)last=t}for(let i=0;i<sy.length;i++)for(let t=sy[i].start;t<sy[i].end;t++)owner[t]=i;return{left,right,owner}}
export function vector(text,z,sy,g,t,out=new Float32Array(N)){let k=0;for(const j of [0,-1,1,-2,2,-4,4,-8,8])out[k++]=norm(z[t+j]);const i=g.owner[t],s=sy[i];for(const j of [-2,-1,0,1,2,3])out[k++]=norm(z[sy[i+j]?.start]);
 for(const j of [-1,0,1]){const c=cls(text[t+j]);for(let a=1;a<=8;a++)out[k++]=+(c===a)}
 out[k++]=Math.min(12,t-s.start)/12;out[k++]=Math.min(12,s.end-t)/12;out[k++]=+(s.start===t);out[k++]=Math.min(12,s.end-s.start)/12;
 out[k++]=Math.min(12,sy[i-1]?.text.length||0)/12;out[k++]=Math.min(12,sy[i+1]?.text.length||0)/12;out[k++]=g.left[t]/24;out[k++]=g.right[t]/24;out[k++]=Math.min(12,t)/12;out[k++]=Math.min(12,text.length-t)/12;
 if(k!==N)throw Error('feature dimensions '+k);return out}
