const seg=new Intl.Segmenter('th',{granularity:'grapheme'});
export function safeGaps(text){
 return new Set([...seg.segment(text)].map(x=>x.index).filter(at=>at>0&&at<text.length&&!/[เแโใไ]/u.test(text[at-1])&&!/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u.test(text[at])&&!(/\s/u.test(text[at-1])&&/\s/u.test(text[at]))));
}
export function check(text,r){
 if(!r||Object.keys(r).sort().join(',')!=='confidence,id,reviewerId,tokens,uncertaintyPositions')throw Error('schema');
 const g=safeGaps(text),a=r.tokens;
 if(!Array.isArray(a)||!a.length||a.some(t=>typeof t!=='string'||!t.length)||a.join('')!==text)throw Error('reconstruction');
 let p=0,c=new Set,prevWS=false;
 for(const t of a){const ws=/^\s+$/u.test(t);if(/\s/u.test(t)&&!ws||prevWS&&ws)throw Error('whitespace');prevWS=ws;p+=t.length;if(p<text.length){if(!g.has(p))throw Error('illegal cut '+p);c.add(p)}}
 const u=r.uncertaintyPositions;if(!['high','uncertain'].includes(r.confidence)||!Array.isArray(u)||(r.confidence==='high'&&u.length)||u.some((at,i)=>!Number.isInteger(at)||!g.has(at)||(i&&at<=u[i-1])))throw Error('uncertainty');
 return {cuts:c,uncertainty:u,high:r.confidence==='high',unlocalized:r.confidence==='uncertain'&&!u.length};
}
