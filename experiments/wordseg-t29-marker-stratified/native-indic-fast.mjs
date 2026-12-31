// Same generic soft orthographic features as native-indic.mjs, optimized with
// codepoint tables and per-syllable precomputation. No word dictionary.
const rows=['กขคฆง','จฉชฌญ','ฏฐฑฒณ','ตถทธน','ปผพภม'];
const V=new Int8Array(128).fill(-1), F=new Uint16Array(128),C=new Uint8Array(128), nativeOnset=new Uint8Array(128*128);
const idx=c=>{const k=c?c.charCodeAt(0)-0xe00:-1;return k>=0&&k<128?k:0};
for(let g=0;g<5;g++)for(let k=0;k<5;k++)V[idx(rows[g][k])]=5*g+k;
for(let k=0;k<128;k++){
 const c=String.fromCharCode(k+0xe00);let f=0;
 if(/[่้๊๋]/u.test(c))f|=1;
 if(/[ฆฌญฎฏฐฑฒณธภศษฬ]/u.test(c))f|=2;
 if(/[ศษฤฦ]/u.test(c))f|=4;
 if(/[์ฺ]/u.test(c))f|=16;
 if(/[ะัาำิีึืุูเแโใไๅ]/u.test(c))f|=32;
 if(/[ใึื]/u.test(c))f|=64;
 if(/[กดบงนมยว]/u.test(c))f|=128;
 if(/[ก-ฮ]/u.test(c))f|=256;
 if(/[ี]/u.test(c))f|=512;
 if(/[ยอ]/u.test(c))f|=1024;
 if(/[ร]/u.test(c))f|=2048;
 if(/[ส]/u.test(c))f|=4096;
 if(/[ตถทธน]/u.test(c))f|=8192;
 if(/[รย]/u.test(c))f|=16384;
 F[k]=f; C[k]=f&256?(f&2?2:1):/[เแโใไ]/u.test(c)?3:f&1?4:f&16?5:f&32?6:7;
}
for(let a=0;a<128;a++)for(let b=0;b<128;b++)nativeOnset[a*128+b]=+(/^(?:[กขคตปพ]ร|[กขคปพ]ล|[กขค]ว|ห[งญนมยรลว]|อย)$/u.test(String.fromCharCode(a+0xe00,b+0xe00)));
const pairTable=new Uint8Array(128*128);
for(let a=0;a<128;a++)for(let b=0;b<128;b++){
 const fa=F[a],fb=F[b];if(!(fa&256)||!(fb&256))continue;
 let x=V[a],y=V[b],z=0;if(x>=0&&y>=0&&Math.floor(x/5)===Math.floor(y/5)){
  let p=x%5,q=y%5;z=((p===0&&(q===0||q===1))||(p===2&&(q===2||q===3))||p===4)?1:2;
 }
 const no=nativeOnset[a*128+b];
 pairTable[a*128+b]=z|(a===b?4:0)|((fa&2048)&&(fb&2048)?8:0)|
 ((fa&4096)&&(fb&8192)?16:0)|((fb&16384)&&!no?32:0)|(no?64:0);
}
const pack=(a,b)=>a+512*b;
export function prepareNativeIndic(text,sy){
 const n=text.length,codes=Uint8Array.from(text,idx),f=Uint16Array.from(codes,x=>F[x]),pairs=new Uint8Array(n+1);
 for(let t=1;t<n;t++)pairs[t]=pairTable[codes[t-1]*128+codes[t]];
 const props=(a,b)=>{if(a===b)return 0;let z=0;for(let k=a;k<b;k++){
  z|=f[k]&119; // tone, rare, sans, silent, explicit, native-vowel
  if(k+1<b&&(pairs[k+1]&8))z|=8;
  if((f[k]&512)&&((k+1<b&&f[k+1]&1024)||(k+2<b&&(f[k+1]&1)&&(f[k+2]&1024))))z|=64;
 } return ((z^32)&127)|(f[b-1]&128);};
 const edges=(a,b)=>{let nc=0,np=0,ns=0,ng=0;for(let k=a;k<b;k++){
  nc+=+(!!(f[k]&256));if(k+1>=b)continue;const p=pairs[k+1];np+=+(!!(p&1));ns+=+(!!(p&48));ng+=+(!!(p&4));
 } return [Math.min(7,nc),Math.min(3,np),Math.min(3,ns),Math.min(3,ng)];};
 const near=(t,d,mask)=>{for(let j=1;j<=6;j++){const k=t+d*(j-1)+(d<0?-1:0);if(f[k]&mask)return j}return 0};
 const syP=sy.map(s=>props(s.start,s.end)),syE=sy.map(s=>edges(s.start,s.end));
 return{codes,f,pairs,props,edges,near,syP,syE,n};
}
export function nativeIndicFeatures(text,t,sy,i,cache=prepareNativeIndic(text,sy)){
 const{codes,pairs,props,edges,near,syP,syE,n}=cache,s=sy[i],l=sy[i-1]?.text||'',c=s.text,r=sy[i+1]?.text||'';
 const la=Math.max(0,t-6),rb=Math.min(n,t+6),l3=Math.max(0,t-3),r3=Math.min(n,t+3),pNL=props(l3,t),pNR=props(t,r3);
 const pl=syP[i-1]||0,pc=syP[i],pr=syP[i+1]||0,pL=props(la,t),pR=props(t,rb),le=edges(la,t),re=edges(t,rb),ce=syE[i],at=pairs[t],prev=pairs[t-1]||0,next=pairs[t+1]||0;
 const vi=k=>k>=0&&k<n?V[codes[k]]+1:0,cl=k=>k>=0&&k<n?C[codes[k]]:0;
 const sPos=t-s.start,sLen=c.length,endDist=s.end-t;
 return [at,prev,next,pack(prev,at),pack(at,next),vi(t-1),vi(t),pack(vi(t-1),vi(t)),
 cl(t-1)+8*cl(t),cl(t-2)+8*cl(t-1)+64*cl(t),cl(t-1)+8*cl(t)+64*cl(t+1),pNL,pNR,pack(pNL,pNR),pL,pR,pack(pL,pR),pl,pc,pr,pack(pl,pc),pack(pc,pr),
 le[0]+8*re[0],le[1]+4*re[1],le[2]+4*re[2],le[3]+4*re[3],ce[0]+8*ce[1]+32*ce[2]+128*ce[3],
 near(t,-1,2)+8*near(t,1,2),near(t,-1,1)+8*near(t,1,1),near(t,-1,4)+8*near(t,1,4),near(t,-1,16)+8*near(t,1,16),near(t,-1,32)+8*near(t,1,32),
 Math.min(11,sPos)+12*Math.min(11,endDist),pack(pc,Math.min(11,sPos)),pack(pc,Math.min(11,endDist)),pack(pl,Math.min(11,l.length)),pack(pr,Math.min(11,r.length)),Math.min(11,l.length)+12*Math.min(11,sLen)+144*Math.min(11,r.length),pack(at,pc),pack(at,pL^pR)];
}
