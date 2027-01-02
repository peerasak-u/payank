import fs from 'node:fs';import crypto from 'node:crypto';
import {features}from './features.mjs';import{initialSpans}from '../T358-dotted-initial-shape/shape.mjs';
const P='../rebuild/',rows=fs.readFileSync(P+'v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json')),root=JSON.parse(fs.readFileSync(P+'group-roots-private.json'));
const neo=fs.readFileSync('../T370-marker-training-consensus/accepted-private.jsonl','utf8').trim().split('\n').map(JSON.parse);
if(neo.length!==98)throw Error('consensus count');const groups=new Map();
function index(id){return Number(BigInt('0x'+crypto.createHash('sha256').update('T371-family-v1:'+id).digest('hex'))%3n)}
let contrast=neo.map(r=>{const g=groups.get(r.pairFamily)??[];g.push(r);groups.set(r.pairFamily,g);const match=initialSpans(r.text).filter(([a,b])=>a===r.targetStart&&b===r.targetEnd);if(match.length!==1)throw Error('target shape');if(![0,1,false,true].includes(r.targetWhole))throw Error('label');return{domain:'contrast',group:r.pairFamily,fold:index(r.pairFamily),y:+r.targetWhole,features:[...features(r.text,r.targetStart,r.targetEnd)]}});
for(const a of groups.values())if(a.length!==2||a[0].targetWhole===a[1].targetWhole)throw Error('family pair');
const counts={};for(const a of groups.values())counts[a[0].cohort]=(counts[a[0].cohort]||0)+1;
const old=[];
for(let i=0;i<rows.length;i++){const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;
 let at=0,spans=new Set();for(const t of r.tokens){spans.add(at+':'+(at+t.length));at+=t.length}
 for(const [a,b] of initialSpans(r.text)){if(!spans.has(a+':'+b))throw Error('old negative support changed');old.push({domain:'old',group:String(root[i]),fold:fold[i],y:1,features:[...features(r.text,a,b)]})}
}
const out=[];
for(let k=0;k<3;k++){
 const train=[...contrast,...old].filter(r=>r.fold!==k),held=contrast.filter(r=>r.fold===k);
 const tr=contrast.filter(r=>r.fold!==k);
 const count=(a,y)=>a.filter(r=>r.y===y).length;
 const valid=held.length/2>=8&&tr.length/2>=20;
 if(new Set(train.filter(r=>r.domain==='contrast').map(r=>r.group)).size!==tr.length/2)throw Error('train families');
 out.push({fold:k,trainContrastPos:count(tr,1),trainContrastNeg:count(tr,0),heldPos:count(held,1),heldNeg:count(held,0),trainOldPositive:train.filter(r=>r.domain==='old').length,trainOldRoots:new Set(train.filter(r=>r.domain==='old').map(r=>r.group)).size,pass:valid});
 fs.writeFileSync('fold'+k+'-train-private.jsonl',train.map(r=>JSON.stringify(r)).join('\n')+'\n');
}
const gate=groups.size>=40&&Object.values(counts).every(n=>n>=12)&&out.every(r=>r.pass);
fs.writeFileSync('prepare-aggregate.json',JSON.stringify({families:groups.size,cohorts:counts,contrastRows:contrast.length,oldPos:old.length,folds:out,gate},null,2)+'\n');console.log({families:groups.size,cohorts:counts,contrastRows:contrast.length,oldPos:old.length,folds:out,gate});
