// Generic phonological/orthographic features only. No lexical or etymology lookup.
// Soft evidence for a boundary classifier, not a claim of deterministic origin.
// Thai consonant rows tradition: positions 1/3 can precede same row or following
// aspirate, nasal position 5 can precede same row members. Graph pairs only.
const rows=['กขคฆง','จฉชฌญ','ฏฐฑฒณ','ตถทธน','ปผพภม'];
const varga=new Int8Array(128).fill(-1);
for(let g=0;g<rows.length;g++)for(let j=0;j<5;j++)varga[rows[g].charCodeAt(j)-0xe00]=g*5+j;
const cons=/^[ก-ฮ]$/u, tone=/[่้๊๋]/u,rare=/[ฆฌญฎฏฐฑฒณธภศษฬ]/u;
const sans=/[ศษฤฦ]/u,lead=/[เแโใไ]/u,explicit=/[ะัาำิีึืุูเแโใไๅ]/u;
const nativeV=/[ใึื]|[ีื][่้๊๋]?[ยอ]/u, silent=/[์ฺ]/u;
const nativeCoda=/^[กดบงนมยว]$/u, nativeOnset=/^(?:[กขคตปพ]ร|[กขคปพ]ล|[กขค]ว|ห[งญนมยรลว]|อย)$/u;
function vi(c){const k=c?c.charCodeAt(0)-0xe00:-1;return k>=0&&k<128?varga[k]:-1}
function pair(a,b){
 if(!cons.test(a||'')||!cons.test(b||''))return 0;
 let x=vi(a),y=vi(b),z=0;if(x>=0&&y>=0&&Math.floor(x/5)===Math.floor(y/5)){
  let p=x%5,q=y%5;
  if((p===0&&(q===0||q===1))||(p===2&&(q===2||q===3))||p===4)z=1;
  else z=2;
 }
 return z | ((a===b?1:0)<<2) | ((a==='ร'&&b==='ร'?1:0)<<3) |
  ((a==='ส'&&/[ตถทธน]/u.test(b)?1:0)<<4) | ((/[รย]/u.test(b)&&!nativeOnset.test(a+b)?1:0)<<5) |
  ((nativeOnset.test(a+b)?1:0)<<6);
}
function cl(c){
 if(!c)return 0;
 if(cons.test(c))return rare.test(c)?2:1;
 if(lead.test(c))return 3;
 if(tone.test(c))return 4;
 if(silent.test(c))return 5;
 if(explicit.test(c))return 6;
 return 7;
}
function props(s){
 if(!s)return 0;
 let z=(tone.test(s)?1:0)|(rare.test(s)?2:0)|(sans.test(s)?4:0)|(s.includes('รร')?8:0)|
 (silent.test(s)?16:0)|(!explicit.test(s)?32:0)|(nativeV.test(s)?64:0)|
 (nativeCoda.test(s[s.length-1])?128:0);
 return z;
}
function edges(s){
 if(!s)return [0,0,0,0];
 let consCount=0, pCount=0, clusterCount=0, gem=0;
 for(let j=0;j<s.length;j++){
  if(cons.test(s[j]))consCount++;
  if(j+1===s.length)continue;
  const p=pair(s[j],s[j+1]);if(p&1)pCount++;if(p&48)clusterCount++;if(p&4)gem++;
 }
 return [Math.min(7,consCount),Math.min(3,pCount),Math.min(3,clusterCount),Math.min(3,gem)]
}
function nearest(text,t,direction,re){
 for(let j=1;j<=6;j++)if(re.test(text[t+direction*(j-1)+(direction<0?-1:0)]||''))return j;
 return 0;
}
const pack=(a,b)=>a+512*b;
export function nativeIndicFeatures(text,t,sy,i){
 const s=sy[i],l=sy[i-1]?.text||'',c=s.text,r=sy[i+1]?.text||'';
 const left=text.slice(Math.max(0,t-6),t),right=text.slice(t,t+6);
 const nearL=text.slice(Math.max(0,t-3),t),nearR=text.slice(t,t+3);
 const pl=props(l),pc=props(c),pr=props(r),pL=props(left),pR=props(right);
 const le=edges(left),re=edges(right),ce=edges(c);
 const at=pair(text[t-1],text[t]),prev=pair(text[t-2],text[t-1]),next=pair(text[t],text[t+1]);
 const sPos=t-s.start, sLen=c.length,endDist=s.end-t;
 let out=[
  at,prev,next,pack(prev,at),pack(at,next),
  vi(text[t-1])+1,vi(text[t])+1,pack(vi(text[t-1])+1,vi(text[t])+1),
  // Cross-boundary and nearby graph patterns; never complete word identities.
  cl(text[t-1])+8*cl(text[t]),cl(text[t-2])+8*cl(text[t-1])+64*cl(text[t]),
  cl(text[t-1])+8*cl(text[t])+64*cl(text[t+1]),
  props(nearL),props(nearR),pack(props(nearL),props(nearR)),
  pL,pR,pack(pL,pR),pl,pc,pr,pack(pl,pc),pack(pc,pr),
  le[0]+8*re[0],le[1]+4*re[1],le[2]+4*re[2],le[3]+4*re[3],
  ce[0]+8*ce[1]+32*ce[2]+128*ce[3],
  nearest(text,t,-1,rare)+8*nearest(text,t,1,rare),
  nearest(text,t,-1,tone)+8*nearest(text,t,1,tone),
  nearest(text,t,-1,sans)+8*nearest(text,t,1,sans),
  nearest(text,t,-1,silent)+8*nearest(text,t,1,silent),
  nearest(text,t,-1,explicit)+8*nearest(text,t,1,explicit),
  Math.min(11,sPos)+12*Math.min(11,endDist),
  pack(pc,Math.min(11,sPos)),pack(pc,Math.min(11,endDist)),
  pack(pl,Math.min(11,l.length)),pack(pr,Math.min(11,r.length)),
  Math.min(11,l.length)+12*Math.min(11,sLen)+144*Math.min(11,r.length),
  pack(at,pc),
  pack(at,pL^pR)
 ];
 if(out.length!==40)throw Error('native Indic feature count '+out.length);
 return out;
}
