import fs from 'node:fs';import crypto from 'node:crypto';
import {features}from '../T371-context-initial-gate/features.mjs';import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),root=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const sources=[['T370','../T370-marker-training-consensus/accepted-private.jsonl'],['T374','../T374-marker-training-consensus/accepted-private.jsonl']];
const bypair=new Map(),bycode=new Map(),parent=new Map(),seenText=new Set();
function find(a){let b=parent.get(a);if(b!==a){b=find(b);parent.set(a,b)}return b}
function union(a,b){a=find(a);b=find(b);if(a!==b){if(a>b)[a,b]=[b,a];parent.set(b,a)}}
for(const [pool,file] of sources){
 const neo=fs.readFileSync(file,'utf8').trim().split('\n').map(JSON.parse);
 if(neo.length!==(pool==='T370'?98:164))throw Error('inventory');
 for(const r of neo){if(seenText.has(r.text))throw Error('duplicate raw');seenText.add(r.text);
  const pair=pool+':'+r.cohort+':'+r.pairFamily;const match=initialSpans(r.text).filter(([a,b])=>a===r.targetStart&&b===r.targetEnd);if(match.length!==1)throw Error('shape');
  const code=r.text.slice(r.targetStart,r.targetEnd);if(!parent.has(pair))parent.set(pair,pair);
  if(bycode.has(code))union(pair,bycode.get(code));else bycode.set(code,pair);
  const a=bypair.get(pair)??[];a.push({...r,pool,pair,code});bypair.set(pair,a);
 }
}
for(const a of bypair.values())if(a.length!==2||a[0].targetWhole===a[1].targetWhole||a[0].code!==a[1].code)throw Error('pair identity');
function index(id){return Number(BigInt('0x'+crypto.createHash('sha256').update('T373-family-v1:'+id).digest('hex'))%3n)}
const contrast=[...bypair.values()].flat().map(r=>({domain:'contrast',pool:r.pool,group:find(r.pair),pair:r.pair,fold:index(find(r.pair)),y:+r.targetWhole,features:[...features(r.text,r.targetStart,r.targetEnd)]}));
const familyCounts=Object.fromEntries(sources.map(([pool])=>[pool,[...bypair.values()].filter(x=>x[0].pool===pool).length]));
const map=Object.fromEntries([...bypair.keys()].map(p=>[p,index(find(p))]));
fs.writeFileSync('pair-folds-private.json',JSON.stringify(map));
const old=[];
for(let i=0;i<rows.length;i++){const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 let at=0,spans=new Set();for(const t of r.tokens){spans.add(at+':'+(at+t.length));at+=t.length}
 for(const [a,b] of initialSpans(r.text)){if(!spans.has(a+':'+b))throw Error('old negative support changed');old.push({domain:'old',group:String(root[i]),fold:fold[i],y:1,features:[...features(r.text,a,b)]})}
}
const out=[];
for(let k=0;k<3;k++){
 const train=[...contrast,...old].filter(r=>r.fold!==k),held=contrast.filter(r=>r.fold===k),tr=contrast.filter(r=>r.fold!==k);
 const count=(a,y)=>a.filter(r=>r.y===y).length,heldByPool=Object.fromEntries(sources.map(([pool])=>[pool,held.filter(r=>r.pool===pool).length/2]));
 const valid=held.length/2>=12&&tr.length/2>=45&&Object.values(heldByPool).every(n=>n>=8);
 const heldGroups=new Set(held.map(r=>r.group));if(tr.some(r=>heldGroups.has(r.group)))throw Error('group leak');
 out.push({fold:k,trainContrastPos:count(tr,1),trainContrastNeg:count(tr,0),heldPos:count(held,1),heldNeg:count(held,0),heldByPool,trainOldPositive:train.filter(r=>r.domain==='old').length,trainOldRoots:new Set(train.filter(r=>r.domain==='old').map(r=>r.group)).size,pass:valid});
 fs.writeFileSync('fold'+k+'-train-private.jsonl',train.map(r=>JSON.stringify(r)).join('\n')+'\n');
}
const gate=Object.values(familyCounts).every(n=>n>=40)&&out.every(r=>r.pass);
const aggregate={families:bypair.size,familyCounts,coarsestGroups:new Set(contrast.map(r=>r.group)).size,contrastRows:contrast.length,oldPos:old.length,folds:out,gate};
fs.writeFileSync('prepare-aggregate.json',JSON.stringify(aggregate,null,2)+'\n');console.log(aggregate);
