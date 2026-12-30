// CC BY-SA 4.0 lexical data (separate from engine); see NOTICE and metadata.
export function createLex(buf){
 if(buf.byteLength!==65536)throw Error('bad lexical membership size');
 return (s,start,end)=>{
  if(end-start<2||end-start>24)return 0;
  let a=2166136261,b=0x9e3779b9;
  for(let j=start;j<end;j++){const c=s.charCodeAt(j);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x5bd1e995)}
  b|=1;for(let i=0;i<5;i++){const h=(a+Math.imul(i,b))&524287;if(!(buf[h>>3]&(1<<(h&7))))return 0}
  // Longer intact dictionary words are useful evidence; never mandate a cut.
  return end-start<=3?.6:1;
 };
}
