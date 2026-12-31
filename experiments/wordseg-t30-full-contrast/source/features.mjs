import {syllableFeatures,legal} from '../arena-t25-nodict-contrast/package/base/syllable-features.mjs';
import {hash} from '../arena-t25-nodict-contrast/package/base/features.mjs';
export const H=1<<20,N=69;
const h=(v,ns,p=0)=>{let k=(v^Math.imul(ns,0x9e3779b9)^Math.imul(p,0x27d4eb2d))>>>0;k=Math.imul(k^(k>>>16),0x7feb352d)>>>0;k=Math.imul(k^(k>>>15),0x846ca68b)>>>0;return(k^(k>>>16))&(H-1)};
const cls=c=>!c?0:/^[กจฎฏดตบปอ]$/u.test(c)?1:/^[ขฉฐถผฝศษสห]$/u.test(c)?2:/^[ก-ฮ]$/u.test(c)?3:/^[เแโใไ]$/u.test(c)?4:/^[ะาๅำ]$/u.test(c)?5:/^[ัิีึืฺุู]$/u.test(c)?6:/^[่้๊๋]$/u.test(c)?7:8;
const pairs=[[0,0],[1,0],[0,1],[1,1],[2,1],[1,2],[2,2],[3,1],[1,3],[3,3]];
function gram(s,a,b,shape){let x=0;for(let j=a;j<b;j++)x=(Math.imul(x,16777619)+(shape?cls(s[j]):s.charCodeAt(j)||0))>>>0;return x}
// All cues are orthographic/phonotactic, never exact word identities.
// A weak presyllable is only a soft clue. Khmer/Indic/modern loans and native
// compound lookalikes may share these patterns.
function cue(w){
 const cs=[...w].filter(c=>/[ก-ฮ]/u.test(c));
 const explicit=/[ะาๅำัิีึืุูเแโใไ]/u.test(w);
 const tone=/[่้๊๋]/u.test(w),karan=/์/u.test(w),short=/[ะ็ั]/u.test(w);
 const codaLike=(cs.length>=2&&/[ก-ฮ]$/u.test(w));
 const coda= codaLike ? cs.at(-1) : '';
 const nasal=/[งญณนม]/u.test(coda),coronal=/[จญรล]/u.test(coda);
 const marked=/[ซฟฮ]/u.test(coda),indic=/[ฎฏฐฑฒณธภศษฬฤฦ]/u.test(w);
 const doubled=/รร/u.test(w),cluster=/(?:^[เแโใไ])?[ก-ฮ]{2}/u.test(w)&&/^(?:[เแโใไ])?[ก-ฮ]{2}/u.test(w);
 const initialNoncanonical=/^[เแโใไ]?[ก-ฮ]{2}[ะาๅำัิีึืุูเแโใไ]/u.test(w)&&!/^[เแโใไ]?(?:[กขคตปพ]ร|[กขคปพ]ล|[กขค]ว|ห[งญนมยรลว]|อย|ทร|[จซศส]ร)/u.test(w);
 const weakOpen=(cs.length===1&&w.length<=3&&!tone&&(!explicit||short));
 const weakNasal=(nasal||/ำ/u.test(w))&&w.length<=3&&!tone;
 const finalCluster=/[ก-ฮ]{2,3}$/u.test(w)&&cs.length>=3;
 return {len:Math.min(w.length,8),c:Math.min(cs.length,5),explicit:+explicit,tone:+tone,karan:+karan,short:+short,coda:+codaLike,nasal:+nasal,coronal:+coronal,marked:+marked,indic:+indic,doubled:+doubled,cluster:+cluster,nc:+initialNoncanonical,weakOpen:+weakOpen,weakNasal:+weakNasal,finalCluster:+finalCluster};
}
function pack(a,b){return a+32*b}
export function* features(text){
 const {sy,x,local}=syllableFeatures(text), cues=sy.map(a=>cue(a.text)),empty=cue('');
 for(let i=0;i<sy.length;i++){
  const r=sy[i],k=i*6,prev=i>0?x[k-6]:0,next=i+1<sy.length?x[k+6]:0;
  for(let p=0;p<r.end-r.start;p++){
   const t=r.start+p;if(!t||!legal(text,t))continue;
   const a=local[(i*12+p)*2],b=local[(i*12+p)*2+1],u=x[k],l=x[k+1],rr=x[k+2],bl=x[k+3],shape=x[k+5],f=[h(p,0)];
   for(let j=0;j<6;j++)f.push(h(x[k+j],j+1,p));
   f.push(h(a,7),h(b,8),h(b,9,p),h(a+(shape<<13),10),h(b+(shape<<14),11),h(b+(u<<14),12),h(a+(u<<13),13),h(prev,14,p),h(next,15,p),h(a+(l<<13),16),h(a+(rr<<13),17),h(b+(l<<14),18),h(b+(rr<<14),19),h(b+(bl<<14),20));
   const L=[],R=[];let lv=0,rv=0;
   for(let j=1;j<=5;j++){lv=(Math.imul(lv,16777619)+(text.charCodeAt(t-j)||0))>>>0;rv=(Math.imul(rv,16777619)+(text.charCodeAt(t+j-1)||0))>>>0;L.push(lv);R.push(rv);f.push(h(lv,21+(j-1)*2),h(rv,22+(j-1)*2))}
   for(let q=0;q<pairs.length;q++)f.push(h((Math.imul(L[pairs[q][0]],31)+R[pairs[q][1]])>>>0,31+q));
   if(f.length!==41)throw Error('base feature count');
   // 28 fixed cues. Use prior/next Payank syllables plus structural location.
   const Lc=cues[i-1]||empty,Rc=cues[i]||empty,R2=cues[i+1]||empty,L2=cues[i-2]||empty;
   const inside=p>0, at=t===r.start, left=text[t-1]||'',right=text[t]||'';
   const v=[
    pack(Lc.weakOpen,Rc.len),pack(Lc.weakNasal,Rc.len),pack(Lc.weakOpen,Rc.coda),pack(Lc.weakNasal,Rc.coronal),
    pack(Lc.weakOpen,Rc.coronal),pack(Lc.weakNasal,Rc.nasal),pack(Lc.doubled,Rc.coronal),pack(Lc.doubled,Rc.len),
    pack(Lc.coronal,Rc.weakOpen),pack(Lc.nasal,Rc.weakOpen),pack(Lc.marked,Rc.explicit),pack(Lc.marked,Rc.karan),
    pack(Lc.karan,Rc.len),pack(Lc.karan,Rc.explicit),pack(Lc.finalCluster,Rc.weakOpen),pack(Lc.nc,Rc.len),
    pack(L2.tone+2*Lc.tone,Rc.tone+2*R2.tone),pack(Lc.indic+2*Rc.indic,L2.indic+2*R2.indic),
    pack(Lc.karan+2*Rc.karan,L2.karan+2*R2.karan),pack(Lc.nc+2*Rc.nc,L2.nc+2*R2.nc),
    pack(Lc.weakOpen+2*Lc.weakNasal,Rc.weakOpen+2*Rc.weakNasal),pack(Lc.len,Rc.len),
    pack(Lc.coda+2*Lc.explicit,Rc.coda+2*Rc.explicit),
    pack(+/[ก-ฮ]/u.test(left),+/[ก-ฮ]/u.test(right)),
    pack(+/[์็]/u.test(left),+/[เแโใไ]/u.test(right)),
    pack(+inside,Rc.karan+2*Rc.finalCluster+4*Rc.doubled+8*Rc.nc),
    pack(+inside,Rc.coronal+2*Rc.marked+4*Rc.indic),
    pack(+at,Lc.short+2*Rc.short+4*Lc.explicit+8*Rc.explicit)
   ];
   for(let j=0;j<v.length;j++)f.push(h(v[j],100+j));
   if(f.length!==N)throw Error('feature count '+f.length);yield{t,f};
  }
 }
}
