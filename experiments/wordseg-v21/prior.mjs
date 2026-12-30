// Small signed hashed log-odds prior, trained on independent spans.
export const N=16384,MAXSPAN=24,QUANT=16;
const mix=x=>{x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);return (x^(x>>>16))>>>0};
export function* hashes(s,start,maxEnd){let a=2166136261,b=0x9e3779b9;for(let j=start+1;j<=maxEnd;j++){const c=s.charCodeAt(j-1);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x5bd1e995);yield [j,mix(a),mix(b)]}}
export function createPrior(bytes){if(bytes.length!==2*N)throw Error('bad prior');const t=new Int8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 return (s,i,j)=>{if(j-i>MAXSPAN)return 0;let a,b;for(const z of hashes(s,i,j)){a=z[1];b=z[2]}return (t[a&(N-1)]*(a>>>31?-1:1)+t[N+(b&(N-1))]*(b>>>31?-1:1))/(2*QUANT)}
}
