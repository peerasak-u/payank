const C=/[ก-ฮ]/u,TH=/^[ก-ฮะ-ฺเ-๎]+$/u,RARE=/[ฆฌญฎฏฐฑฒณธภศษฬฤฦ]/u;
const TONE=/[่้๊๋]/u,LEAD=/[เแโใไ]/u,MARK=/[ะ-ฺ็-๎]/u;const NATIVE_CODA=/^[กดบงนมยวรล]$/u;
const VARGA=['กขคฆง','จฉชฌญ','ฏฐฑฒณ','ตถทธน','ปผพภม'];
const group=c=>VARGA.findIndex(g=>g.includes(c));
const count=(w,re)=>[...w].filter(c=>re.test(c)).length;
const implicit=x=>x?.analysis?.rule?.startsWith('สระแฝง')??false;
const open=x=>!!x.analysis&&!x.analysis.coda;
const weak=x=>implicit(x)&&open(x)&&x.text.length<=2;
export function feats(text,first,last,sy){
 const seq=sy.slice(first,last+1),w=text.slice(seq[0].start,seq.at(-1).end);
 const a=seq[0],b=seq.at(-1),prev=sy[first-1],next=sy[last+1];
 let homo=0,hetero=0,nasal=0,double=0,cluster=0,sil=0,unc=0,imp=0,op=0,codas=0,rareCoda=0,weakN=0,shapeRR=0,adjC=0,engCoda=0;
 for(let i=0;i<w.length-1;i++){let u=w[i],v=w[i+1];if(!C.test(u)||!C.test(v))continue;adjC++;let g=group(u),h=group(v);if(g>=0&&g===h){homo++;if(VARGA[g].indexOf(u)===4)nasal++}else hetero++;if(u===v)double++;if(u==='ร'&&v==='ร')shapeRR++;}
 for(const s of seq){if(!s.analysis){unc++;continue}const q=s.analysis;cluster+=+(q.onset?.length>1);sil+=+(!!q.silent);imp+=+implicit(s);op+=+open(s);weakN+=+weak(s);codas+=+(!!q.coda);rareCoda+=+(!!q.coda&&!NATIVE_CODA.test(q.coda));engCoda+=+(!!q.coda&&/^[ฟซชจลรศษสฮ]|.{2}/u.test(q.coda));}
 const L=w.length;const K=seq.length;
 // Geometry control (first two) and generic orthographic/phonological evidence only.
 return [L,K,count(w,C),count(w,RARE),count(w,TONE),count(w,LEAD),count(w,MARK),count(w,/์/u),count(w,/ฤ|ฦ/u),count(w,/ศ|ษ/u),count(w,/็/u),count(w,/ฺ/u),homo,hetero,nasal,double,shapeRR,adjC,cluster,sil,unc,imp,op,codas,rareCoda,engCoda,weakN,+weak(a),+weak(b),+open(a),+open(b),+implicit(a),+implicit(b),+(!!a.analysis?.silent),+(!!b.analysis?.silent),+(!!a.analysis?.coda&&!NATIVE_CODA.test(a.analysis.coda)),+(!!b.analysis?.coda&&!NATIVE_CODA.test(b.analysis.coda)),+(!!prev&&weak(prev)),+(!!next&&weak(next)),+(!!prev?.analysis?.silent),+(!!next?.analysis?.silent),+(!!prev&&implicit(prev)),+(!!next&&implicit(next)),+(!!prev?.analysis?.coda),+(!!next?.analysis?.coda),+(!!prev&&RARE.test(prev.text)),+(!!next&&RARE.test(next.text)),+(!!prev&&TONE.test(prev.text)),+(!!next&&TONE.test(next.text)),+(!!prev&&prev.kind!=='syllable'),+(!!next&&next.kind!=='syllable')];
}
