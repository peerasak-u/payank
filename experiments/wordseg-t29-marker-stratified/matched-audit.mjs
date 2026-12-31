// After model freeze, paired category comparisons by held target family, with
// exact UTF-16 length and representative source matching. No lexical identities emitted.
import fs from'node:fs';
const P=JSON.parse(fs.readFileSync('partition-private.json')),rows=fs.readFileSync('../t23-refine-data/train.jsonl','utf8').trim().split('\n').map(JSON.parse);
const mods={base41:(await import('./package-base41/node-loader.mjs')).tokenize,indic81:(await import('./package-indic81/node-loader.mjs')).tokenize};
const prediction={};for(const [k,tok]of Object.entries(mods)){const R=new Map;for(const i of P.held){let a=0;const spans=new Set,t=tok(rows[i].text);if(t.join('')!==rows[i].text)throw Error('roundtrip');for(const w of t){spans.add(a+':'+(a+w.length));a+=w.length}R.set(i,spans)}prediction[k]=R}
function group(g){const sources=new Set,n={base41:0,indic81:0};let total=0;for(const i of g.goldRows){sources.add(rows[i].source);let pos=0;for(const w of rows[i].tokens){if(w===g.target){total++;for(const [k,R]of Object.entries(prediction))n[k]+=+R.get(i).has(pos+':'+(pos+w.length))}pos+=w.length}}return{total,base41:n.base41,indic81:n.indic81,delta:(n.indic81-n.base41)/total,length:g.target.length,source:rows[Math.min(...g.goldRows)].source}}
const marker=P.groups.filter(g=>g.fold===1&&g.orthographicCue!=='none'),none=P.groups.filter(g=>g.fold===1&&g.orthographicCue==='none');
const pairs=[];
for(const g of marker){if(g.matchGroup==null)continue;const x=none.find(n=>n.matchGroup===g.matchGroup);if(!x)throw Error('matched marker missing');const a=group(g),b=group(x);if(a.length!==b.length||a.source!==b.source)throw Error('matching violation');pairs.push({cue:g.orthographicCue,a,b})}
const summarize=x=>{const n=x.length,agg=(side,k)=>x.reduce((s,r)=>s+r[side][k],0),mean=(side,k)=>x.reduce((s,r)=>s+r[side][k]/r[side].total,0)/n;
 const groupMean={marker:{base41:mean('a','base41'),indic81:mean('a','indic81')},control:{base41:mean('b','base41'),indic81:mean('b','indic81')}}
 return {pairs:n,markerOccurrences:agg('a','total'),controlOccurrences:agg('b','total'),markerExact:{base41:agg('a','base41'),indic81:agg('a','indic81')},controlExact:{base41:agg('b','base41'),indic81:agg('b','indic81')},groupMean,differenceOfGains:groupMean.marker.indic81-groupMean.marker.base41-groupMean.control.indic81+groupMean.control.base41}
}
const overall=summarize(pairs),byCue={};for(const cue of new Set(pairs.map(x=>x.cue)))byCue[cue]=summarize(pairs.filter(x=>x.cue===cue));
let seed=20261239,boot=[],rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let k=0;k<2000;k++){let x=[];for(let j=0;j<pairs.length;j++)x.push(pairs[Math.floor(rand()*pairs.length)]);boot.push(summarize(x).differenceOfGains)}boot.sort((a,b)=>a-b);
const out={note:'Matched pairs exact representative source & UTF-16 length; family group mean exact recall; diagnostic CIs bootstrap 2000 paired families; orthographic proxies are NOT etymology gold.',overall,byCue,pairedBootstrap95:[boot[50],boot[1950]]};
fs.writeFileSync('matched-aggregate.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out))
