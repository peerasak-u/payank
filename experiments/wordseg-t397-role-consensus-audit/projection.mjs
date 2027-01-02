// Exact T385 retained neighborhood geometry; no model import or prediction access.
const ws=/^\s+$/u;
export function initialSpans(text){return [...text.matchAll(/(?:^|(?<=\s))(?:[ก-ฮ]{1,2}\.){2,4}(?=$|\s)/gu)].map(x=>[x.index,x.index+x[0].length])}
export function retained(text,a,b,pre){
 let at=0;const tokens=pre.map((t,index)=>{let s=at;at+=t.length;return {t,index,s,e:at}});
 if(pre.join('')!==text||at!==text.length||pre.some(t=>!t))throw Error('pretoken surface mismatch');
 const L=tokens.findIndex(x=>x.s===a),R=tokens.findIndex(x=>x.e===b);if(L<0||R<L)return null;
 const others=initialSpans(text).filter(([i,j])=>i!==a||j!==b);
 let units=[];
 for(const [side,start,step]of [['L',L-1,-1],['R',R+1,1]]){
  let n=0;
  for(let i=start;i>=0&&i<tokens.length&&n<8;i+=step){const q=tokens[i];if(ws.test(q.t))continue;n++;
   const suppressed=others.some(([u,v])=>q.s<v&&q.e>u);
   units.push({...q,side,distance:n-1,keepStart:side==='L'?Math.max(q.s,q.e-12):q.s,keepEnd:side==='L'?q.e:Math.min(q.e,q.s+12),suppressed});
  }
 }
 return units;
}
export function project(text,spans,units){
 if(!units||!spans.length)return{visible:false,indices:[]};
 const used=new Set();let visible=true;
 for(const [s,e]of spans){let has=false;
  for(let p=s;p<e;p++){if(/\s/u.test(text[p]))continue;
   const u=units.find(q=>!q.suppressed&&p>=q.keepStart&&p<q.keepEnd);
   if(!u){visible=false;continue}used.add(u.index);has=true;
  }
  if(!has)visible=false;
 }
 return{visible:visible&&used.size>0,indices:[...used].sort((a,b)=>a-b)};
}
export function roleAgreement(text,A,B,units){
 const a=project(text,A.spans,units),b=project(text,B.spans,units);
 const high=A.confidence==='high'&&B.confidence==='high'&&A.type!=='unknown'&&B.type!=='unknown';
 const sameType=A.type===B.type,visible=a.visible&&b.visible,sameProjection=JSON.stringify(a.indices)===JSON.stringify(b.indices);
 return {dualHigh:high,sameType,visible,sameProjection,agreed:high&&sameType&&visible&&sameProjection};
}
