import fs from 'node:fs';
import{factorTarget}from '../T390-factorized-marker-labels/factor-consensus.mjs';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),raw=read('candidate-raw-private.jsonl'),a=new Map(read('combined-author-private.jsonl').map(x=>[x.id,x])),b=new Map(['a','b'].flatMap(c=>read('fulltext-review-'+c+'-private.jsonl')).map(x=>[x.id,x])),q=new Set(JSON.parse(fs.readFileSync('overlap-quarantine-private.json')));
if(raw.length!==80||a.size!==80||b.size!==80||new Set(raw.map(x=>x.id)).size!==80)throw Error('inventory');
const groups=new Map(),stats={raw:80,quarantined:q.size,valid:0,semanticMismatch:0,eligibleRows:0,completePairs:0,byAuthor:{a:0,b:0},coarsestGroups:0,gate:false};
for(const r of raw){const x=a.get(r.id),y=b.get(r.id);if(!x||!y)throw Error('reference missing');const f=factorTarget(r.text,x,y,q.has(r.id));stats.valid++;const good=f.eligible&&f.interAll&&(!f.y||f.wholeExact);stats.semanticMismatch+=!good&&!q.has(r.id);stats.eligibleRows+=good;
 const g=x.cohort+':'+x.pairFamily,z=groups.get(g)??[];z.push({id:r.id,text:r.text,pairFamily:g,groupFamily:x.cohort+':'+x.groupFamily,author:x.cohort,targetStart:x.targetStart,targetEnd:x.targetEnd,targetWhole:x.targetWhole,good});groups.set(g,z)}
const accepted=[];
for(const g of groups.values()){if(g.length!==2||g[0].targetWhole===g[1].targetWhole||g[0].text.slice(g[0].targetStart,g[0].targetEnd)!==g[1].text.slice(g[1].targetStart,g[1].targetEnd))throw Error('pair invariant');if(g.every(x=>x.good)){stats.completePairs++;stats.byAuthor[g[0].author]++;accepted.push(...g.map(({good,...r})=>r))}}
const parent=new Map(),code=new Map();function find(x){let p=parent.get(x);if(p===x)return x;p=find(p);parent.set(x,p);return p}function union(x,y){x=find(x);y=find(y);if(x!==y){if(x>y)[x,y]=[y,x];parent.set(y,x)}}
for(const r of accepted){if(!parent.has(r.groupFamily))parent.set(r.groupFamily,r.groupFamily);const c=r.text.slice(r.targetStart,r.targetEnd);if(code.has(c))union(r.groupFamily,code.get(c));else code.set(c,r.groupFamily)}
for(const r of accepted)r.groupFamily=find(r.groupFamily);
stats.coarsestGroups=new Set(accepted.map(x=>x.groupFamily)).size;
stats.gate=stats.completePairs>=30&&stats.byAuthor.a>=10&&stats.byAuthor.b>=10;
fs.writeFileSync('consensus-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats);
if(stats.gate)fs.writeFileSync('accepted-manifest-private.jsonl',accepted.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx'});else process.exitCode=2;
