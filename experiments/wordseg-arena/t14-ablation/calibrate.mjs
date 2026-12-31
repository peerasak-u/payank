import fs from'node:fs';import crypto from'node:crypto';import{createModel}from'./runtime.mjs';import{createModel as rawModel}from'./raw-runtime.mjs';import{runs}from'./syllable-features.mjs';import{other,post}from'./rules.mjs';
const rows=fs.readFileSync('../../t11-expanded-data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
const split=r=>parseInt(crypto.createHash('sha256').update(r.text).digest('hex').slice(0,2),16)%2;
const spans=ts=>{let p=0,s=[];for(const t of ts){let q=p;p+=t.length;if(t.trim())s.push(q+':'+p)}return s};
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f));
const arms=['full','raw'];
function prepare(arm,part){
 const model=(arm==='raw'?rawModel:createModel)(json(arm+'.json'),read(arm+'.bin'));
 return rows.filter(r=>split(r)===part).map(r=>({...r,gold:new Set(spans(r.tokens)),parts:runs(r.text).map(q=>q.thai?{text:q.text,z:model.boundary(q.text)}:other(q.text,{name:'mixed'}))}))
}
function calc(records,th){const src={};let G=0,P=0,T=0,exact=0;
 for(const r of records){let got=[];for(const q of r.parts){if(Array.isArray(q)){got.push(...q);continue}let a=0;for(let i=1;i<q.z.length;i++)if(q.z[i]>th){got.push(q.text.slice(a,i));a=i}got.push(q.text.slice(a))}
  got=post(got,{name:'mixed',abbr:true});if(got.join('')!==r.text)throw Error('lossless');const p=spans(got),n=p.filter(x=>r.gold.has(x)).length;const s=src[r.source]??=[0,0,0];s[0]+=r.gold.size;s[1]+=p.length;s[2]+=n;G+=r.gold.size;P+=p.length;T+=n;if(n===p.length&&n===r.gold.size)exact++
 }
 const by=Object.fromEntries(Object.entries(src).map(([k,[g,p,t]])=>[k,2*t/(g+p)]));
 return{macro:Object.values(by).reduce((a,b)=>a+b,0)/Object.keys(by).length,micro:2*T/(G+P),n:records.length,exact,by}
}
if(process.argv.includes('--report')){
 const fit=json('calibration.json'),held={},models={};
 for(const arm of arms){held[arm]=calc(prepare(arm,1),fit.find(x=>x.arm===arm).threshold);models[arm]=(arm==='raw'?rawModel:createModel)({...json(arm+'.json'),threshold:fit.find(x=>x.arm===arm).threshold},read(arm+'.bin'))}
 const sr=fs.readFileSync('../../s3/data/dev.jsonl','utf8').trim().split('\n').map(JSON.parse);
 const sample=Array.from({length:100},(_,i)=>sr[Math.floor(i*sr.length/100)].text);for(let j=0;j<3;j++)for(const arm of arms)sample.forEach(x=>models[arm].tokenize(x));
 const ms={full:[],raw:[]};for(let j=0;j<9;j++)for(const arm of (j%2?arms.slice().reverse():arms)){const t=performance.now();sample.forEach(x=>models[arm].tokenize(x));ms[arm].push(performance.now()-t)}
 const latency=Object.fromEntries(arms.map(a=>[a,ms[a].sort((a,b)=>a-b)[4]]));
 console.log(JSON.stringify({fit,held,latencyMs:latency,chars100:sample.join('').length,fitFullMinusRaw:fit.find(r=>r.arm==='full').macro-fit.find(r=>r.arm==='raw').macro,heldFullMinusRaw:held.full.macro-held.raw.macro},null,2));process.exit(0)
}
if(rows.length!==339||rows.filter(r=>split(r)===0).length!==165)throw Error('expanded clean split');
const result=[];
for(const arm of arms){const a=prepare(arm,0),grid=[];for(let i=-8;i<=8;i++){const threshold=i*.25;grid.push({arm,threshold,...calc(a,threshold)})}grid.sort((a,b)=>b.macro-a.macro||b.micro-a.micro);result.push(grid[0])}
fs.writeFileSync('calibration.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
