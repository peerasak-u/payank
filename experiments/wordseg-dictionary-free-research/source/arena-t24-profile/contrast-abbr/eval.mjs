import fs from'node:fs';import{apply}from'../abbr-candidates.mjs';import{post}from'../package/base/rules.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),rows=read('../t18-repair-data/dev.jsonl'),dev=read('abbr-dev.jsonl'),challenge=JSON.parse(fs.readFileSync('contrast-abbr/features-private.json')),ps=JSON.parse(fs.readFileSync('contrast-abbr/predictions.json')),orig=JSON.parse(fs.readFileSync('abbr-linear.json'));
function oldprob(x){let z=orig.biases[0][0];orig.weights[0].forEach(([w],i)=>z+=w*x[i]);return 1/(1+Math.exp(-z))}
for(const rs of [dev,challenge]){let o=0;for(const r of rs){r.off=o;o+=r.cs.length}}
function tok(r,name,threshold,which){return name==='T23'?post(r.raw,{name:'mixed',abbr:true}):name==='T24'?apply(r.raw,r.cs,r.cs.map(c=>oldprob(c.x)),.3):apply(r.raw,r.cs,ps[name][which].slice(r.off,r.off+r.cs.length),threshold)}
const span=t=>{let i=0,o=new Set;for(const v of t){if(v.trim())o.add(i+':'+(i+v.length));i+=v.length}return o},gold=rows.map(r=>span(r.tokens)),fold=r=>parseInt(r.textSha256.slice(0,2),16)&1;
function dscore(name,t,split){let by={},count=0;for(const d of dev){const r=rows[d.row];if(fold(r)!==split)continue;const p=span(tok(d,name,t,'dev')),g=gold[d.row],c=[...p].filter(x=>g.has(x)).length,a=by[r.source]??=[0,0,0];a[0]+=c;a[1]+=p.size;a[2]+=g.size;count++}return Object.values(by).reduce((z,[a,b,c])=>z+2*a/(b+c),0)/Object.keys(by).length}
function cscore(name,t,split){const out={positive:{n:0,correct:0},negative:{n:0,correct:0}};for(const r of challenge){if(r.split!==split)continue;const p=tok(r,name,t,'contrast');let off=0,good=false;if(p.join('')!==r.text)throw Error('roundtrip');for(const v of p){const a=off;off+=v.length;
 if(r.kind==='positive'&&a===r.a&&off===r.b)good=true;
 if(r.kind==='negative'&&a===r.punct&&v==='.')good=true;
}
const o=out[r.kind];o.n++;o.correct+=+good
}for(const v of Object.values(out))v.rate=v.correct/v.n;return out}
const baseFit=dscore('T23',0,0),arms=[];
for(const name of Object.keys(ps))for(const threshold of [.3,.5,.7,.85,.95]){const devFit=dscore(name,threshold,0),c=cscore(name,threshold,'fit');arms.push({name,threshold,devFit,stressFit:c,min:Math.min(c.negative.rate,c.positive.rate),balanced:(c.negative.rate+c.positive.rate)/2,eligible:devFit>=baseFit-.003})}
const eligible=arms.filter(r=>r.eligible).sort((a,b)=>b.min-a.min||b.balanced-a.balanced||b.devFit-a.devFit);
const winner=eligible[0]??null;
const reference=Object.fromEntries(['T23','T24'].map(name=>[name,{devFit:dscore(name,0,0),devHeld:dscore(name,0,1),stressFit:cscore(name,0,'fit'),stressHeld:cscore(name,0,'held')}]));
const result={reference,fitTop:eligible.slice(0,5),winner:winner?{...winner,devHeld:dscore(winner.name,winner.threshold,1),stressHeld:cscore(winner.name,winner.threshold,'held')}:null};
fs.writeFileSync('contrast-abbr/result-private.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2))
