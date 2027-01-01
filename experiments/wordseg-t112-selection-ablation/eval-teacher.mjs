import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{pathToFileURL}from'node:url';
const P=process.cwd(),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||process.cwd();
const data={old:fs.readFileSync(R+'/t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>(parseInt(r.textSha256.slice(0,2),16)&1)===0)};
for(const[k,d]of [['T54','payank-t54-own-teacher'],['T55','payank-t55-mixed-teacher'],['T56','payank-t56-real-teacher'],['T57','payank-t57-numeric-structure'],['T63','payank-t63-clean-expansion'],['T67','payank-t67-targeted-clean'],['T71','payank-t71-coverage-repair'],['T84','payank-t84-context-diversity'],['T92','payank-t92-contrast-coverage'],['T99','payank-t99-long-lexical-coverage']])data[k]=fs.readFileSync(W+'/'+d+'/dataset-final-private.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>r.partition==='fit');
function spans(a){let i=0,s=new Set;for(const v of a){if(v.trim())s.add(i+':'+(i+v.length));i+=v.length}return s}
function score(rows,pred){const sum=[0,0,0],by={},cat={};let exact=0;for(let i=0;i<rows.length;i++){const r=rows[i],p=pred[i];if(p.join('')!==r.text)throw Error('roundtrip');const a=spans(p),b=spans(r.tokens),n=[...a].filter(k=>b.has(k)).length,c=by[r.source||r.domain]??=[0,0,0,0],d=cat[r.category||r.domain||r.source||'unknown']??=[0,0,0,0];for(let j=0;j<3;j++){c[j]+=[n,a.size,b.size][j];d[j]+=[n,a.size,b.size][j];sum[j]+=[n,a.size,b.size][j]}c[3]++;d[3]++;exact+=+(n===a.size&&n===b.size)}
const f1=c=>2*c[0]/Math.max(1,c[1]+c[2]),micro=f1(sum),macro=Object.values(by).reduce((s,c)=>s+f1(c),0)/Object.keys(by).length;return {rows:rows.length,micro,macro,objective:(macro+micro)/2,exact,bySource:Object.fromEntries(Object.entries(by).map(([k,c])=>[k,{rows:c[3],f1:f1(c)}])),byCategory:Object.fromEntries(Object.entries(cat).map(([k,c])=>[k,{rows:c[3],f1:f1(c)}]))}}
export function evaluate(tokenize){const s={};for(const[k,a]of Object.entries(data))s[k]=score(a,a.map(r=>tokenize(r.text)));const fresh=Object.entries(s).filter(([k])=>k!=='old').reduce((a,[k,v])=>a+v.objective,0)/10;return {scores:s,fresh,objective:(s.old.objective+fresh)/2}};
const bytes=d=>fs.readdirSync(d,{recursive:true}).reduce((a,f)=>{const s=fs.statSync(d+'/'+f);return a+(s.isFile()?s.size:0)},0);
const manifest=d=>Object.fromEntries(fs.readdirSync(d,{recursive:true}).filter(f=>fs.statSync(d+'/'+f).isFile()).sort().map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(d+'/'+f)).digest('hex')]));
const mode=process.argv[2]||'teacher',pkgDir=P+'/'+(mode==='teacher'?'packages':'student-packages'),finalDir=P+'/'+(mode==='teacher'?'teacher-final':'final');
const groups={},arms=[];
for(const id of fs.readdirSync(pkgDir).sort()){
 if(mode==='teacher'&&!id.endsWith('float'))continue;
 const d=pkgDir+'/'+id,{createModel}=await import(pathToFileURL(d+'/runtime.mjs')),cfg=JSON.parse(fs.readFileSync(d+'/result.json')),w=fs.readFileSync(d+'/weights.bin');let best=null;
 for(const threshold of [-.6,-.3,0,.3,.6]){const a=evaluate(createModel({...cfg,threshold},w).tokenize),v={id,threshold,...a,rawBytes:bytes(d)};if(!best||v.objective>best.objective)best=v}
 arms.push(best);console.log(id,best.threshold,best.scores.old.objective,best.fresh,best.objective,best.rawBytes);
 const group=id.split('-')[0];if(!groups[group]||best.objective>groups[group].objective)groups[group]=best;
}
const selected=[];for(const a of Object.values(groups)){const d=finalDir+'/'+a.id;fs.cpSync(pkgDir+'/'+a.id,d,{recursive:true});const cfg=JSON.parse(fs.readFileSync(d+'/result.json'));cfg.threshold=a.threshold;fs.writeFileSync(d+'/result.json',JSON.stringify(cfg)+'\n');a.rawBytes=bytes(d);a.files=manifest(d);selected.push(a.id)}
fs.writeFileSync(P+'/'+(mode==='teacher'?'teacher-fit.json':'frozen-fit.json'),JSON.stringify({scope:'T112 controlled matched Wiki selection. Fit only (old parity fit + T54/55/56/57/63/67/71/84/92/99 fit, equally weighted fresh), same threshold grid and objective. No held/official.',arms,selected},null,2)+'\n');
