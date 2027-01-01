import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';import readline from'node:readline';import{pathToFileURL}from'node:url';
const P=path.dirname(new URL(import.meta.url).pathname),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||process.cwd();
const stage=process.argv[2];if(!['teacher','student'].includes(stage))throw Error('stage');
async function fitRows(file,fn){const out=[];for await(const l of readline.createInterface({input:fs.createReadStream(file),crlfDelay:Infinity})){if(!l.trim())continue;const r=JSON.parse(l);if(fn(r))out.push({text:r.text,tokens:r.tokens,source:r.source,domain:r.domain,category:r.category})}return out}
const data={old:await fitRows(R+'/t18-repair-data/dev.jsonl',r=>(parseInt(r.textSha256.slice(0,2),16)&1)===0)};
for(const[k,d]of [['T54','payank-t54-own-teacher'],['T55','payank-t55-mixed-teacher'],['T56','payank-t56-real-teacher'],['T57','payank-t57-numeric-structure'],['T63','payank-t63-clean-expansion'],['T67','payank-t67-targeted-clean'],['T71','payank-t71-coverage-repair'],['T84','payank-t84-context-diversity'],['T92','payank-t92-contrast-coverage'],['T99','payank-t99-long-lexical-coverage'],['T109','payank-t109-name-context']])data[k]=await fitRows(W+'/'+d+'/dataset-final-private.jsonl',r=>r.partition==='fit');
function spans(a){let i=0,s=new Set;for(const v of a){if(v.trim())s.add(i+':'+(i+v.length));i+=v.length}return s}
function cuts(a){let i=0,s=new Set;for(const v of a){i+=v.length;if(i>0)s.add(i)}s.delete(i);return s}
function stat(){return{tp:0,pred:0,gold:0,rows:0,exact:0,falseCut:0,missingCut:0}}
function add(a,b,p,g,c){const n=[...a].filter(k=>b.has(k)).length;c.tp+=n;c.pred+=a.size;c.gold+=b.size;c.rows++;c.exact+=+(n===a.size&&n===b.size);c.falseCut+=[...p].filter(k=>!g.has(k)).length;c.missingCut+=[...g].filter(k=>!p.has(k)).length}
const f1=c=>2*c.tp/Math.max(1,c.pred+c.gold);
function score(rows,tokenize,detail){const total=stat(),by={},category={};for(const r of rows){const p=tokenize(r.text);if(p.join('')!==r.text)throw Error('roundtrip');const a=spans(p),b=spans(r.tokens),pc=cuts(p),gc=cuts(r.tokens),key=r.source||r.domain||'unknown';for(const c of [total,by[key]??=stat(),...(!detail?[]:[category[r.category||r.domain||key]??=stat()])])add(a,b,pc,gc,c)}
const micro=f1(total),macro=Object.values(by).reduce((s,c)=>s+f1(c),0)/Object.keys(by).length;return{...total,micro,macro,objective:(macro+micro)/2,...(detail?{bySource:Object.fromEntries(Object.entries(by).map(([k,v])=>[k,{...v,f1:f1(v)}])),byCategory:Object.fromEntries(Object.entries(category).map(([k,v])=>[k,{...v,f1:f1(v)}]))}:{})}}
function evaluate(tokenize,detail=false){const scores={};for(const[k,a]of Object.entries(data))scores[k]=score(a,tokenize,detail);const fresh=Object.keys(scores).filter(k=>k!=='old').reduce((s,k)=>s+scores[k].objective,0)/11;return{scores,fresh,objective:(scores.old.objective+fresh)/2}}
const files=d=>fs.readdirSync(d,{recursive:true}).filter(f=>fs.statSync(d+'/'+f).isFile());
const size=d=>files(d).reduce((s,f)=>s+fs.statSync(d+'/'+f).size,0);
const manifest=d=>Object.fromEntries(files(d).sort().map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(d+'/'+f)).digest('hex')]));
const dir=stage==='teacher'?'teachers':'packages',arms=[],groups={};
for(const id of fs.readdirSync(P+'/'+dir).sort()){
 const d=P+'/'+dir+'/'+id,{createModel}=await import(pathToFileURL(d+'/runtime.mjs')),cfg=JSON.parse(fs.readFileSync(d+'/result.json')),w=fs.readFileSync(d+'/weights.bin');let best=null;const grid=[];
 for(const threshold of [-.6,-.3,0,.3,.6]){
  const z=evaluate(createModel({...cfg,threshold},w).tokenize);grid.push({threshold,objective:z.objective,old:z.scores.old.objective,fresh:z.fresh});const r={id,threshold,...z,rawBytes:size(d)};if(!best||r.objective>best.objective)best=r;
 }
 Object.assign(best,evaluate(createModel({...cfg,threshold:best.threshold},w).tokenize,true));best.grid=grid;arms.push(best);
 const key=stage==='teacher'?id.split('-')[0]:id.split('-').slice(0,2).join('-');
 if(!groups[key]||best.objective>groups[key].objective)groups[key]=best;
 console.log(id,best.threshold,best.objective,best.scores.old.objective,best.fresh,best.rawBytes);
}
const selected=[],finaldir=stage==='teacher'?'teacher-final':'final';for(const a of Object.values(groups)){
 const d=P+'/'+finaldir+'/'+a.id;fs.cpSync(P+'/'+dir+'/'+a.id,d,{recursive:true});const cfg=JSON.parse(fs.readFileSync(d+'/result.json'));cfg.threshold=a.threshold;fs.writeFileSync(d+'/result.json',JSON.stringify(cfg)+'\n');a.rawBytes=size(d);a.files=manifest(d);selected.push(a.id);
}
const best=Object.values(groups).sort((a,b)=>b.objective-a.objective||a.rawBytes-b.rawBytes)[0].id;
const ctrl=stage==='teacher'?W+'/payank-t114-granularity-ablation/teacher-final/hardS-ep8':W+'/payank-t117-hardS-champion/packages/T114-hardS';
const {tokenize:ctl}=await import(pathToFileURL(ctrl+'/node-loader.mjs'));
const control={id:stage==='teacher'?'T114-hardS-frozen':'T117-hardS-frozen',...evaluate(ctl,true),rawBytes:size(ctrl),threshold:JSON.parse(fs.readFileSync(ctrl+'/result.json')).threshold};
const scope=stage==='teacher'?'T126 two fixed epoch-8 b18 hard-S float teachers; only matched active vs random trusted additions differ. Fit-only.':'T126 matched active-random b18 2-bit students, teacher-only and fixed common mix. Fit-only frozen best per policy/mode, all checkpoints and zero-threshold metrics reported. Neither held nor official evaluated.';
fs.writeFileSync(P+'/'+(stage==='teacher'?'teacher-fit.json':'frozen-fit.json'),JSON.stringify({scope,arms,selected,best,control},null,2)+'\n');
