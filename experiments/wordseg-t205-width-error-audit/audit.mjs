import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import readline from'node:readline';import{pathToFileURL}from'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||'/tmp/payank-next';

async function fitRows(file,fn){const out=[];for await(const l of readline.createInterface({input:fs.createReadStream(file),crlfDelay:Infinity})){if(!l.trim())continue;const r=JSON.parse(l);if(fn(r))out.push({text:r.text,tokens:r.tokens,source:r.source,domain:r.domain,category:r.category})}return out}
const data={old:await fitRows(R+'/t18-repair-data/dev.jsonl',r=>(parseInt(r.textSha256.slice(0,2),16)&1)===0)};
for(const[k,d]of [['T54','payank-t54-own-teacher'],['T55','payank-t55-mixed-teacher'],['T56','payank-t56-real-teacher'],['T57','payank-t57-numeric-structure'],['T63','payank-t63-clean-expansion'],['T67','payank-t67-targeted-clean'],['T71','payank-t71-coverage-repair'],['T84','payank-t84-context-diversity'],['T92','payank-t92-contrast-coverage'],['T99','payank-t99-long-lexical-coverage'],['T109','payank-t109-name-context']])data[k]=await fitRows(W+'/'+d+'/dataset-final-private.jsonl',r=>r.partition==='fit');
const known=new Set();
for(const d of [W+'/payank-t121-active-growth/clean-train-private.jsonl',W+'/payank-t157-natural-train/train-new-private.jsonl',W+'/payank-t164-social-raw/train-new-private.jsonl'])for await(const line of readline.createInterface({input:fs.createReadStream(d),crlfDelay:Infinity})){if(!line.trim())continue;const r=JSON.parse(line);if(r.partition!=='train')throw Error('train');for(const v of r.tokens)if(v.trim())known.add(v)}
const M={T131:'payank-t175-lossless-assets/packages/full-br',b18a:'payank-t197-width/packages/b18-6101-ep4',b18b:'payank-t197-width/packages/b18-7103-ep4',b20a:'payank-t197-width/packages/b20-6101-ep4',b20b:'payank-t197-width/packages/b20-7103-ep4'};
const rows=Object.values(data).flat();if(rows.length!==785)throw Error('fit rows');
function spans(a){let p=0,s=[];for(const t of a){let q=p;p+=t.length;if(t.trim())s.push({q,p,t})}return s}
function cuts(a){let p=0,s=new Set;for(const t of a){p+=t.length;s.add(p)}s.delete(p);return s}
function type(t){const thai=/[ก-๙]/u.test(t),lat=/[A-Za-z]/u.test(t),num=/[0-9๐-๙]/u.test(t);if(thai&&(lat||num))return'mixed';if(lat)return'latin';if(num&&!thai)return'number';if(/^\p{Script=Thai}+$/u.test(t))return 'thai';return'other'}
function length(t){const n=[...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(t)].length;return n<=2?'1-2':n<=4?'3-4':n<=7?'5-7':n<=11?'8-11':'12+'}
function stat(){return {gold:0,correct:0,splitInside:0,missingEdges:0,splitWords:0,mergedWords:0}}
const out={};
for(const[k,d]of Object.entries(M)){const{tokenize}=await import(pathToFileURL(W+'/'+d+'/node-loader.mjs'));let total=stat(),byLength={},byType={},byOOV={},byCohort={},falseCut=0,missingCut=0;
for(const [cohort,rr]of Object.entries(data))for(const r of rr){const p=tokenize(r.text),a=cuts(p),b=cuts(r.tokens);if(p.join('')!==r.text)throw Error('lossless');
falseCut+=[...a].filter(x=>!b.has(x)).length;missingCut+=[...b].filter(x=>!a.has(x)).length;
const gold=spans(r.tokens),pred=new Set(spans(p).map(x=>x.q+':'+x.p));for(const w of gold){const inner=[...a].filter(x=>x>w.q&&x<w.p).length,miss=+(w.q>0&&!a.has(w.q))+ +(w.p<r.text.length&&!a.has(w.p)),ok=pred.has(w.q+':'+w.p);for(const v of [total,byLength[length(w.t)]??=stat(),byType[type(w.t)]??=stat(),byOOV[(type(w.t)==='thai'?(known.has(w.t)?'thai-known':'thai-unseen'):'nonthai-or-mixed')]??=stat(),byCohort[cohort]??=stat()]){v.gold++;v.correct+=ok;v.splitInside+=inner;v.missingEdges+=miss;v.splitWords+=inner>0;v.mergedWords+=miss>0}}
}out[k]={total,byLength,byType,byOOV,byCohort,falseCut,missingCut};}
fs.writeFileSync(P+'/aggregate.json',JSON.stringify({scope:'785 fixed historical pre-T143 fit rows only, not held/official, no per-word data released. Compare frozen b18 and b20 model error shape. OOV relative exact token surfaces of own training only, representation not a runtime dictionary. Missing edge counts can double-count adjacent words; diagnostic, not causal.',models:out},null,2)+'\n');
for(const[k,x]of Object.entries(out))console.log(k,x.total,x.falseCut,x.missingCut,x.byOOV);
