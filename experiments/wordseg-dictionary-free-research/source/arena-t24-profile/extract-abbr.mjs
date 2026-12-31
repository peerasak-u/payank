import fs from 'node:fs';import{createExpertModel}from'./package/runtime.mjs';import{runs}from'./package/base/syllable-features.mjs';import{other}from'./package/base/rules.mjs';import{candidates}from'./abbr-candidates.mjs';
const p='./package/',r=f=>fs.readFileSync(p+f),cfg=JSON.parse(r('result.json')),m=createExpertModel(cfg,r('experts.bin'),r('router.bin'),JSON.parse(r('base/result.json')),r('base/weights.bin'));
export function rawTokenize(text){let out=[];for(const q of runs(text)){if(!q.thai){out.push(...other(q.text,{name:'mixed'}));continue}const{z,delta}=m.boundary(q.text);let a=0;for(let t=1;t<z.length;t++)if(z[t]+cfg.lambda*delta[t]>cfg.threshold){out.push(q.text.slice(a,t));a=t}out.push(q.text.slice(a))}return out}
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
for(const [g,file]of process.argv.slice(2).entries()){
 const rows=read(file),out=fs.createWriteStream(g===0?'abbr-train.jsonl':'abbr-dev.jsonl');let n=0,pos=0,all=0;
 for(const [row,r]of rows.entries()){
  if(g===0&&(!/[.ฯ]/u.test(r.text)||r.verifiedCuts&&!/reviewed|^authored-/.test(r.source)))continue;
  if(!r.tokens||r.tokens.join('')!==r.text||r.text.length>1000)continue;
  let off=0;const gold=new Set;for(const w of r.tokens){gold.add(off+':'+(off+w.length));off+=w.length}
  const raw=rawTokenize(r.text),cs=candidates(raw);
  if(g===1)out.write(JSON.stringify({row,raw,cs})+'\n');
  else for(const c of cs){const y=+gold.has(c.start+':'+c.end);out.write(JSON.stringify({row,y,x:c.x})+'\n');n++;pos+=y}
  all++;
 }out.end();console.log({g,all,n,pos})
}
