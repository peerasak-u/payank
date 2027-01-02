import{typedCertificate}from'./certificate.mjs';import{initialSpans}from'../T358-dotted-initial-shape/shape.mjs';
function locate(z,a,b){const q=z.proposals.filter(v=>v.start===a&&v.end===b);return q.length===1?q[0]:null}
function markers(text,a,b,z){
 const groups=text.slice(a,b).match(/[ก-ฮ]{1,2}\./gu);let q=a;return groups.map(t=>{const p=q;q+=t.length;return locate(z,p,q)})
}
export function reachable(z,text,a,b){const whole=locate(z,a,b);return Boolean(whole&&markers(text,a,b,z).every(Boolean)&&!z.chosen.some(q=>q.start<b&&q.end>a&&(q.start<a||q.end>b)))}
export function route(text,z){
 const kk=initialSpans(text);if(kk.length!==1)return{tokens:z.tokens,plans:[],reason:kk.length?'multiple-candidate':'no-candidate'};
 const [a,b]=kk[0],whole=locate(z,a,b);
 if(!whole||!z.chosen.some(q=>q.start===a&&q.end===b)||!reachable(z,text,a,b))return{tokens:z.tokens,plans:[],reason:'not-reachable-selected'};
 const offsets=[0];for(const p of z.pre)offsets.push(offsets.at(-1)+p.length);const edges=new Set(offsets),k=text.slice(a,b).match(/[ก-ฮ]{1,2}\./gu).length;
 const cert=typedCertificate(text,a,b,k,edges);if(cert.kind==='native')return{tokens:z.tokens,plans:[],reason:cert.reason};
 let force=[];
 if(cert.kind==='code')force=markers(text,a,b,z);
 else if(cert.kind==='symbol'){
  let q=a;for(const t of text.slice(a,b).match(/[ก-ฮ]{1,2}\./gu)){
   const e=q+t.length,d=e-1;
   // Retain exact existing pre-token units only; never fabricate a new arc.
   const i=offsets.indexOf(q),j=offsets.indexOf(d),h=offsets.indexOf(e);
   if(i<0||j!==i+1||h!==j+1)return{tokens:z.tokens,plans:[],reason:'symbol-unsupported'};
   q=e;
  }
 }
 if(force.some(q=>!q))return{tokens:z.tokens,plans:[],reason:'marker-unsupported'};
 const fmap=new Map(force.map(q=>[q.i,q])),native=new Map(z.chosen.map(q=>[q.i,q])),out=[];
 for(let i=0;i<z.pre.length;){
  const q=fmap.get(i)||(i>=whole.i&&i<whole.j?null:native.get(i));
  if(q){out.push(z.pre.slice(i,q.j).join(''));i=q.j;}else out.push(z.pre[i++]);
 }
 return{tokens:out,plans:[{a,b,kind:cert.kind}],reason:'typed-certificate'};
}
