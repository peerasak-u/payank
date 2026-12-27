import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
// Search uses a temporary instrumented copy of the compiled runtime.
// No experimental weights or mutable search state ship in the library.
const tmp=mkdtempSync(join(tmpdir(),'payank-silent-search-'));
process.on('exit',()=>rmSync(tmp,{recursive:true,force:true}));
cpSync(fileURLToPath(new URL('../dist/',import.meta.url)),tmp,{recursive:true});
writeFileSync(join(tmp,'package.json'),'{"type":"module"}');
const path=join(tmp,'phonology.js');
let source=readFileSync(path,'utf8');
const begin=source.indexOf('const bonus = (c.frame.coda');
const end=source.indexOf('result.push(',begin);
if(begin<0||end<0)throw Error('Unexpected compiled candidate implementation');
source='export const silentVowelWeights={};\n'+source.slice(0,begin)+
'const w=silentVowelWeights; const bonus=(c.frame.coda==="required"?w.required:/[ฎฏฐฑฒณธภศษฬ]/u.test(g.coda)?w.rare:/[ตทถ]/u.test(g.coda)?w.dental:w.ordinary)+(end+1===text.length?w.terminal:w.medial)+(g.coda==="ม"&&mark==="ิ"?w.mi:0)+(learned.test(g.onset)?w.learnedOnset:0)+(learned.test(text[next]??"")||INITIAL_PAIR.test(text.slice(next,next+2))?w.nextRare:0); '+source.slice(end);
writeFileSync(path,source);
const {segment}=await import(pathToFileURL(join(tmp,'index.js')).href);
const {silentVowelWeights:w}=await import(pathToFileURL(path).href);
const base=(await import(pathToFileURL(resolve(process.argv[2])).href)).segment;
const load=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',import.meta.url)));
const dev=load('silent-vowel-dev');
const sets=['fixtures','tuning-chat','heldout-chat','shipping-chat-270','shipping-full-30','round3-holdout-100','round3-sealed-60'];
const regression=sets.flatMap(name=>load(name).map(row=>({name,text:row.text??row.syllables.replaceAll('|',''),gold:Array.isArray(row.syllables)?row.syllables:row.syllables.split('|')})));
const Thai=/[ก-ฮะ-ฺเ-ไๅ็-๎]/u;
function points(s,t){let pos=0;return new Set(t.map(x=>pos+=x.length).filter(p=>p<s.length&&Thai.test(s[p-1])&&Thai.test(s[p])))}
function target(fn,r){return fn(r.text).filter(x=>x.end>r.start&&x.start<r.end).map(x=>x.text).join('|')===r.expected.join('|')}
function err(fn,r){const a=points(r.text,fn(r.text).map(x=>x.text)), b=points(r.text,r.gold);return [...a].filter(i=>!b.has(i)).length+[...b].filter(i=>!a.has(i)).length}
const bg=dev.map(r=>target(base,r)), regBase=regression.map(r=>err(base,r));
let rows=[],count=0;
for(const required of [-5,-3])for(const rare of [-8,-6,-4])for(const ordinary of [-8,-6])for(const dental of [-6,-4,-3])for(const mi of [0,2])for(const terminal of [0,2])for(const learnedOnset of [4,6,8])for(const nextRare of [-8,-6,-4]){
 Object.assign(w,{required,rare,ordinary,dental,mi,terminal,medial:0,learnedOnset,nextRare});count++;
 const g=dev.map(r=>target(segment,r)),correct=g.filter(Boolean).length,reg=bg.filter((x,i)=>x&&!g[i]).length;
 if(reg===0&&segment('อุณหภูมิลดฮวบ').some(s=>s.text==='ภูมิ'))rows.push({w:{...w},correct,reg});
}
rows.sort((a,b)=>b.correct-a.correct||Math.abs(a.w.mi)-Math.abs(b.w.mi));
let best=[],tested=0;
for(const v of rows.slice(0,100)){
 Object.assign(w,v.w); const errors=regression.map(r=>err(segment,r));
 v.regress=regBase.filter((x,i)=>x===0&&errors[i]>0).length;v.error=errors.reduce((a,b)=>a+b,0);v.fixed=errors.filter((x,i)=>x===0&&regBase[i]>0).length;
 best.push(v);tested++;
}
best.sort((a,b)=>a.regress-b.regress||b.correct-a.correct||a.error-b.error||Math.abs(a.w.mi)-Math.abs(b.w.mi));
console.log(JSON.stringify({count,eligible:rows.length,tested,baseDev:bg.filter(Boolean).length,baseError:regBase.reduce((a,b)=>a+b,0),baseExact:regBase.filter(x=>x===0).length,best:best.slice(0,20)},null,2));
