import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import{pathToFileURL}from'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||process.cwd(),BASE=W+'/payank-t57-numeric-structure/packages/file-combo',mode='fit',stage=process.argv[2];if(!['float','student'].includes(stage))throw Error('stage');
const data={old:fs.readFileSync(R+'/t18-repair-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>(parseInt(r.textSha256.slice(0,2),16)&1)===(mode==='fit'?0:1))};
for(const[k,d]of [['T54','payank-t54-own-teacher'],['T55','payank-t55-mixed-teacher'],['T56','payank-t56-real-teacher'],['T57','payank-t57-numeric-structure'],['T63','payank-t63-clean-expansion'],['T67','payank-t67-targeted-clean'],['T71','payank-t71-coverage-repair'],['T84','payank-t84-context-diversity'],['T92','payank-t92-contrast-coverage'],['T99','payank-t99-long-lexical-coverage']])data[k]=fs.readFileSync(W+'/'+d+'/dataset-final-private.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(r=>r.partition===mode);
function spans(a){let i=0,s=new Set;for(const v of a){if(v.trim())s.add(i+':'+(i+v.length));i+=v.length}return s}
function score(rows,pred){const sum=[0,0,0],by={},t=[0,0,0];let exact=0;for(let i=0;i<rows.length;i++){const r=rows[i],p=pred[i];if(p.join('')!==r.text)throw Error('roundtrip');const a=spans(p),b=spans(r.tokens),n=[...a].filter(k=>b.has(k)).length,c=by[r.source||r.domain]??=[0,0,0];for(let j=0;j<3;j++){c[j]+=[n,a.size,b.size][j];sum[j]+=[n,a.size,b.size][j]}exact+=+(n===a.size&&n===b.size)}
const f1=c=>2*c[0]/Math.max(1,c[1]+c[2]),micro=f1(sum),macro=Object.values(by).reduce((s,c)=>s+f1(c),0)/Object.keys(by).length;return {rows:rows.length,micro,macro,objective:(macro+micro)/2,exact}}
const evaluate=tokenize=>{const s={};for(const[k,a]of Object.entries(data))s[k]=score(a,a.map(r=>tokenize(r.text)));const fresh=(s.T54.objective+s.T55.objective+s.T56.objective+s.T57.objective+s.T63.objective+s.T67.objective+s.T71.objective+s.T84.objective+s.T92.objective+s.T99.objective)/10;return {scores:s,fresh,objective:(s.old.objective+fresh)/2}};
const bytes=d=>fs.readdirSync(d,{recursive:true}).reduce((a,f)=>{const s=fs.statSync(d+'/'+f);return a+(s.isFile()?s.size:0)},0);
const manifest=d=>Object.fromEntries(fs.readdirSync(d,{recursive:true}).filter(f=>fs.statSync(d+'/'+f).isFile()).sort().map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(d+'/'+f)).digest('hex')]));
const packageRoot=P+'/'+stage+'-packages',arms=[],groups={},grid=[-.6,-.3,0,.3,.6];
for(const id of fs.readdirSync(packageRoot).sort()){
 const d=packageRoot+'/'+id,{createModel}=await import(pathToFileURL(d+'/runtime.mjs')),cfg=JSON.parse(fs.readFileSync(d+'/result.json')),w=fs.readFileSync(d+'/weights.bin');let best=null,all=[];
 for(const threshold of grid){const a=evaluate(createModel({...cfg,threshold},w).tokenize),v={id,threshold,...a,rawBytes:bytes(d)};all.push(v);if(!best||v.objective>best.objective)best=v}
 arms.push({...best,thresholdGrid:all.map(x=>({threshold:x.threshold,objective:x.objective}))});console.log(id,best.threshold,best.scores.old.objective,best.fresh,best.objective,best.rawBytes);
 const k=id.split('-')[0];if(!groups[k]||best.objective>groups[k].objective)groups[k]=best;
}
const selected=[];
for(const[k,a]of Object.entries(groups)){
 const dir=P+'/'+stage+'-final/'+a.id;fs.cpSync(packageRoot+'/'+a.id,dir,{recursive:true});
 const cfg=JSON.parse(fs.readFileSync(dir+'/result.json'));cfg.threshold=a.threshold;fs.writeFileSync(dir+'/result.json',JSON.stringify(cfg)+'\n');
 a.rawBytes=bytes(dir);a.files=manifest(dir);selected.push(a.id);
}
const best=Object.values(groups).sort((a,b)=>b.objective-a.objective||a.rawBytes-b.rawBytes)[0].id;
fs.writeFileSync(P+'/'+stage+'-frozen-fit.json',JSON.stringify({scope:'T113 nested position quantity ablation: common v9 base, same fit-only selection per arm and stage, 10 equal fresh fit cohorts T54..T99 vs old half; no held or official.',stage,thresholdGrid:grid,arms,selected,selectedDetails:Object.values(groups),best},null,2)+'\n');
