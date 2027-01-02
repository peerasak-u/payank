import fs from 'node:fs';import crypto from'node:crypto';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse);
const items=[...read('../T381-marker-premerge-routing/eligible-exact-private.jsonl'),...read('../T383-context-range-consensus/eligible-exact-private.jsonl'),...read('../T387-stage-context-consensus/eligible-exact-private.jsonl')];
const pairs=new Map(),bycode=new Map(),parent=new Map(),seen=new Set();
function find(a){let b=parent.get(a);if(a!==b){b=find(b);parent.set(a,b)}return b}
function union(a,b){a=find(a);b=find(b);if(a!==b){if(a>b)[a,b]=[b,a];parent.set(b,a)}}
function key(r){return r.pool+':'+r.cohort+':'+r.pairFamily}
for(const r of items){if(seen.has(r.text))throw Error('duplicate raw');seen.add(r.text);const id=key(r),code=r.text.slice(r.targetStart,r.targetEnd);
 if(!parent.has(id))parent.set(id,id);if(bycode.has(code))union(id,bycode.get(code));else bycode.set(code,id);
 const arr=pairs.get(id)??[];arr.push({r,code});pairs.set(id,arr)}
for(const a of pairs.values())if(a.length!==2||a[0].r.targetWhole===a[1].r.targetWhole||a[0].code!==a[1].code)throw Error('pair exact shape');
function idx(id){return Number(BigInt('0x'+crypto.createHash('sha256').update('T385-family-v1:'+id).digest('hex'))%3n)}
const map=Object.fromEntries([...pairs.keys()].map(k=>[k,{group:find(k),fold:idx(find(k))}]));
const count=Object.fromEntries(['T370','T374','T383','T387'].map(p=>[p,[...pairs.values()].filter(a=>a[0].r.pool===p).length]));
if(count.T370!==42||count.T374!==80||count.T383!==52||count.T387!==56)throw Error('pair inventory');
fs.writeFileSync('pair-folds-private.json',JSON.stringify(map));fs.writeFileSync('group-aggregate.json',JSON.stringify({pairs:pairs.size,coarsestGroups:new Set(Object.values(map).map(x=>x.group)).size,byPool:count,rows:items.length},null,2)+'\n');
console.log({pairs:pairs.size,coarsestGroups:new Set(Object.values(map).map(x=>x.group)).size,byPool:count})
