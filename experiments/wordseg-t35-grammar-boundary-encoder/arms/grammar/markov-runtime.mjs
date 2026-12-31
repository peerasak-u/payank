import {sequences}from'./sequence.mjs';
export function createGrammar(data){
 const order=Math.max(...data.orders),classes=data.classes,alpha=data.alpha0,beta=data.beta;
 const streams=data.streams.map(s=>{
  const ids=new Map(s.vocab.map((x,i)=>[x,i])),models={};
  for(const [k,m]of Object.entries(s.classes)){
   const u=m.unigram,b=new Map(),t=new Map(),bt=new Map(),tt=new Map(),add=(m,k,v)=>m.set(k,(m.get(k)||0)+v),V=s.vocab.length;
   for(const[i,j,n]of m.bigram){b.set(i*V+j,n);add(bt,i,n)}
   for(const[i,j,k,n]of m.trigram){t.set((i*V+j)*V+k,n);add(tt,i*V+j,n)}
   models[k]={u,b,t,bt,tt,total:u.reduce((a,b)=>a+b,0)}
  }
  return{ids,V:s.vocab.length,models}
 });
 function scoreSequences(seq,o=order){
  const scores=classes.map(()=>[]);
  for(let k=0;k<streams.length;k++){
   const{ids,V,models}=streams[k],tokens=seq[k].map(x=>ids.get(x)??0).concat(2);
   for(let j=0;j<classes.length;j++){
    const{u,b,t,bt,tt,total}=models[classes[j]];let a=1,i=1,z=0;
    for(const c of tokens){
     let p=((u[c]||0)+alpha)/(total+alpha*V);
     if(o>=1)p=((b.get(i*V+c)||0)+beta*p)/((bt.get(i)||0)+beta);
     if(o>=2)p=((t.get((a*V+i)*V+c)||0)+beta*p)/((tt.get(a*V+i)||0)+beta);
     z+=Math.log(p);a=i;i=c
    }
    scores[j].push(z/tokens.length)
   }
  }
  return scores
 }
 function rawClassScore(seq,label='1',o=order){
  let sum=0;
  for(let k=0;k<streams.length;k++){
   const{ids,V,models}=streams[k],tokens=seq[k].map(x=>ids.get(x)??0).concat(2);
   const{u,b,t,bt,tt,total}=models[label];let a=1,i=1,z=0;
   for(const c of tokens){
    let p=((u[c]||0)+alpha)/(total+alpha*V);
    if(o>=1)p=((b.get(i*V+c)||0)+beta*p)/((bt.get(i)||0)+beta);
    if(o>=2)p=((t.get((a*V+i)*V+c)||0)+beta*p)/((tt.get(a*V+i)||0)+beta);
    z+=Math.log(p);a=i;i=c
   }
   sum+=z
  }
  return sum/streams.length
 }
 return{classes,scoreSequences,rawClassScore,scoreWord:(word,o)=>scoreSequences(sequences(word),o)}
}
export function unpackGrammar(meta,bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const half=offset=>{
  const u=d.getUint16(offset,true),s=u&0x8000?-1:1,e=(u>>10)&31,m=u&1023;
  if(e===0)return s*m*2**-24;if(e===31)return m?NaN:s*Infinity;return s*(1+m/1024)*2**(e-15);
 };
 const streams=meta.streams.map(s=>{
  const cls={};for(const[k,m]of Object.entries(s.classes)){
   let p=m.offset;const uni=[],bi=[],tri=[];
   for(let i=0;i<m.unigrams;i++){uni.push(half(p));p+=2}
   for(let i=0;i<m.bigrams;i++){const key=d.getUint16(p,true);bi.push([key>>6,key&63,half(p+2)]);p+=4}
   for(let i=0;i<m.trigrams;i++){const key=d.getUint16(p,true)+65536*d.getUint8(p+2);tri.push([key>>12,(key>>6)&63,key&63,half(p+3)]);p+=5}
   cls[k]={unigram:uni,bigram:bi,trigram:tri};
  }return{name:s.name,vocab:s.vocab,classes:cls};
 });return{...meta,streams}
}
