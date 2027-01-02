import fs from 'node:fs';
const R=new URL('../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/',import.meta.url).href;
const {runs}=await import(R+'base/syllable-features.mjs'),{features}=await import(R+'features.mjs'),{legal}=await import(R+'base/features.mjs');
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse),raw=read('raw.jsonl'),A=new Map(read('author.private.jsonl').map(r=>[r.id,r])),B=new Map([...read('review-b0-private.jsonl'),...read('review-b1-private.jsonl')].map(r=>[r.id,r]));
if(A.size!==raw.length||B.size!==raw.length)throw Error('inventory');
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),qids=new Set(JSON.parse(fs.readFileSync('overlap-quarantine-private.json'))),families=new Map();
function cuts(t,r,egc){if(!r||!Array.isArray(r.shortTokens)||r.shortTokens.some(s=>typeof s!=='string'||!s.length||s.trim()!==''&&(s.trim()!==s||/\s/u.test(s)))||r.shortTokens.join('')!==t)throw Error('word surface');
 let at=0,S=new Set([0]);for(const z of r.shortTokens){at+=z.length;if(!egc.has(at)||at!==t.length&&!legal(t,at))throw Error('cut not legal');S.add(at)}
 const u=r.uncertaintyPositions;if(!Array.isArray(u)||u.some(x=>!Number.isInteger(x)||x<=0||x>=t.length||!egc.has(x))||new Set(u).size!==u.length||!['high','uncertain'].includes(r.confidence)||r.confidence==='high'&&u.length)throw Error('uncertainty');
 return {S,u,unlocalized:r.confidence==='uncertain'&&!u.length};
}
function positions(t){let a=[];for(const q of runs(t))if(q.thai)for(const {t:p,f}of features(q.text))a.push({at:q.start+p,f});return a}
const stats={raw:raw.length,valid:0,focusRejected:0,partialRowsRejected:0,acceptedFamilies:0,acceptedRows:0,kept:0,cut:0,masked:0,byCategory:{}};
for(const r of raw){const a=A.get(r.id),b=B.get(r.id),egc=new Set([...seg.segment(r.text)].map(x=>x.index));egc.add(r.text.length);const aa=cuts(r.text,a,egc),bb=cuts(r.text,b,egc);stats.valid++;const pos=positions(r.text),g=pos.map(p=>p.at),u=[...aa.u,...bb.u],mask=new Set();
 for(const p of g)if(aa.S.has(p)!==bb.S.has(p))u.push(p);
 for(const p of u){const i=g.findIndex(x=>x>=p);if(i<0){if(g.length)mask.add(g.at(-1));continue}for(const j of [i-1,i,i+1])if(j>=0&&j<g.length)mask.add(g[j]);}
 const f=a.focusPosition,l=a.focusLabel,focusOkay=g.includes(f)&&!mask.has(f)&&+aa.S.has(f)===l&&+bb.S.has(f)===l;const keep=pos.filter(p=>!mask.has(p.at));
 const good=focusOkay&&!aa.unlocalized&&!bb.unlocalized&&!qids.has(r.id)&&keep.length>=8&&keep.length/pos.length>=.6;
 if(!focusOkay)stats.focusRejected++;
 const row={r,a,aa,mask,keep,good};if(!families.has(a.pairFamily))families.set(a.pairFamily,[]);families.get(a.pairFamily).push(row);
}
const matrix=[],accepted=[];
for(const [f,rs]of families){if(rs.length!==2||rs[0].a.focusLabel===rs[1].a.focusLabel||rs[0].a.category!==rs[1].a.category)throw Error('pair shape');if(!rs.every(r=>r.good)){stats.partialRowsRejected+=2;continue}stats.acceptedFamilies++;const cat=stats.byCategory[rs[0].a.category]??={families:0,positions:0};cat.families++;
 for(const z of rs){stats.acceptedRows++;stats.masked+=z.mask.size;for(const {at,f}of z.keep){const s=+z.aa.S.has(at);matrix.push(s,s,...f.slice(0,41));stats.kept++;stats.cut+=s;cat.positions++;}accepted.push({id:z.r.id,text:z.r.text,tokens:z.a.shortTokens,shortOnly:true,maskPositions:[...z.mask],shortMaskPositions:[],longMaskPositions:[],sourceGroup:f,sourceFamily:z.a.category,partition:'train'});}
}
stats.gate=stats.acceptedFamilies>=30&&stats.kept>=1000&&Object.values(stats.byCategory).every(c=>c.families>=12)&&Object.keys(stats.byCategory).length===2;
fs.writeFileSync('accepted-private.jsonl',accepted.map(x=>JSON.stringify(x)).join('\n')+'\n');fs.writeFileSync('partial-positions-private.u32',Buffer.from(new Uint32Array(matrix).buffer));fs.writeFileSync('consensus-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats);
