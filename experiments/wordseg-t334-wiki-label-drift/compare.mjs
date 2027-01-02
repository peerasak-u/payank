import fs from 'node:fs';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs'),{legal}=await import(R+'base/features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const old=read('../rebuild/v13-private.jsonl'),newrows=new Map(read('../T330-natural-manual-short/accepted-private.jsonl').map(r=>[r.id,r])),map=new Map(read('map-private.jsonl').map(r=>[r.id,r])),seg=new Intl.Segmenter('th',{granularity:'grapheme'});
function cutset(tokens,text,check=true){if(tokens.join('')!==text||tokens.some(t=>!t.length||t.trim()!==''&&t.trim()!==t||t.trim()!==''&&/\s/u.test(t)))throw Error('roundtrip whitespace');let at=0,S=new Set();const egc=new Set([...seg.segment(text)].map(r=>r.index));egc.add(text.length);for(const t of tokens){at+=t.length;if(check&&(!egc.has(at)||at!==text.length&&!legal(text,at)))throw Error('legal cut');S.add(at)}return S}
function norm(r,text){const S=cutset(r.shortTokens,text),egc=new Set([...seg.segment(text)].map(r=>r.index));const u=r.uncertaintyPositions;if(!['high','uncertain'].includes(r.confidence)||!Array.isArray(u)||new Set(u).size!==u.length||u.some(x=>!Number.isInteger(x)||x<=0||x>=text.length||!egc.has(x))||r.confidence==='high'&&u.length)throw Error('uncertainty');return{S,u,unlocalized:r.confidence==='uncertain'&&!u.length}}
function positions(text){let out=[];for(const q of runs(text))if(q.thai)for(const {t} of features(q.text))out.push(q.start+t);return out}
const rows=[],corrections=[];let excluded=0;
for(let b=0;b<2;b++){
 const raw=read('raw-b'+b+'.jsonl'),A=new Map(read('review-b'+b+'a-private.jsonl').map(r=>[r.id,r])),B=new Map(read('review-b'+b+'b-private.jsonl').map(r=>[r.id,r]));
 if(raw.length!==A.size||raw.length!==B.size)throw Error('inventory');
 for(const r of raw){const p=map.get(r.id),o=old[p.oldRow],n=newrows.get(p.newID);if(o.text!==r.text||p.text!==r.text||!n)throw Error('identity');
 const a=norm(A.get(r.id),r.text),bb=norm(B.get(r.id),r.text);if(a.unlocalized||bb.unlocalized){excluded++;continue}
 const pos=positions(r.text),mask=new Set(),unc=[...a.u,...bb.u];
 for(const x of pos)if(a.S.has(x)!==bb.S.has(x))unc.push(x);
 for(const x of unc){const i=pos.findIndex(y=>y>=x);if(i<0){if(pos.length)mask.add(pos.at(-1));continue}for(const j of [i-1,i,i+1])if(j>=0&&j<pos.length)mask.add(pos[j]);}
 const oldCut=cutset(o.tokens,o.text,false),oldMask=new Set([...(o.maskPositions||[]),...(o.shortMaskPositions||[]),...(o.longMaskPositions||[])]);
 const keep=pos.filter(x=>!mask.has(x)&&!oldMask.has(x));if(!keep.length){excluded++;continue}
 let orig=0,review=0,add=0,remove=0;
 for(const x of keep){const b=+oldCut.has(x),c=+a.S.has(x);orig+=b;review+=c;if(c>b)add++;if(b>c)remove++;if(c!==b)corrections.push({oldRow:p.oldRow,targetUTF16:x,oldS:b,newS:c,sourceRoot:p.sourceRoot});}
 const nc=cutset(n.tokens,n.text),nm=new Set(n.maskPositions),np=positions(n.text).filter(x=>!nm.has(x));
 rows.push({oldLen:p.oldLen,newLen:p.newLen,oldPositions:pos.length,keep:keep.length,oldCuts:orig,reviewCuts:review,add,remove,newPositions:np.length,newCuts:np.filter(x=>nc.has(x)).length});
 }
}
fs.writeFileSync('counts-private.json',JSON.stringify({excluded,rows}));fs.writeFileSync('corrections-private.jsonl',corrections.map(r=>JSON.stringify(r)).join('\n')+'\n');
console.log('paired rows',rows.length,'corrections',corrections.length)
