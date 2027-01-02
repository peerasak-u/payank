import fs from 'node:fs';import readline from 'node:readline';import crypto from 'node:crypto';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
import {runs,syllableFeatures} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
const P='../rebuild/',roots=JSON.parse(fs.readFileSync(P+'group-roots-private.json')),fold=JSON.parse(fs.readFileSync(P+'row-folds-private.json'));
if(roots.length!==fold.length)throw Error('index alignment');
const oldPaths=['../T413-bmes-teacher','../T414-robust-bmes-teacher','../T415-short-anchor-posterior','../T416-block-router-teacher','../T417-consistent-structured-distill-design'];
let old=new Set(),priorCounts=[],last;for(const p of oldPaths){const d=JSON.parse(fs.readFileSync(p+'/cert-split-private.json'));let s=new Set();for(const j of d)for(const i of j.cert){if(!Number.isInteger(i)||i<0||i>=roots.length)throw Error('bad cert index');s.add(roots[i]);old.add(roots[i]);}priorCounts.push(s.size);last=d}
const rem=new Set(roots.filter(r=>!old.has(r))),lastFit=new Set(last.flatMap(v=>v.fit.map(i=>roots[i])));if(rem.size!==2475||lastFit.size!==2475||[...rem].some(x=>!lastFit.has(x)))throw Error('T417 remaining exact parity');
const allRootFold=new Map();for(let i=0;i<roots.length;i++){if(allRootFold.has(roots[i])&&allRootFold.get(roots[i])!==fold[i])throw Error('original fold leak');allRootFold.set(roots[i],fold[i])}
const hash=x=>crypto.createHash('sha256').update(x).digest(),hex=x=>hash(x).toString('hex'),held=r=>hash('T428-mechanism:'+String(r)).readBigUInt64BE(0)%5n===0n;
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),thai=/^[ก-ฮะ-ฺเ-๎]+$/u,whole=/^[ก-ฮะ-ฺเ-๎ ]+$/u,pre=/[เแโใไ]/u,mark=/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/u,C=/[ก-ฮ]/u,V=/[ะ-ฺเ-ไๅ]/u;
const safeSet=s=>new Set([0,s.length,...[...seg.segment(s)].map(x=>x.index)]);
const safe=(s,t,e)=>e.has(t)&&(t===0||!pre.test(s[t-1]))&&(t===s.length||!mark.test(s[t]));
function info(s){if(!thai.test(s)||mark.test(s[0])||pre.test(s.at(-1)))return null;
 const {sy}=syllableFeatures(s),e=safeSet(s);if(!sy.length||sy[0].start!==0||sy.at(-1).end!==s.length||sy.some((x,i)=>!safe(s,x.start,e)||!safe(s,x.end,e)||(i&&x.start!==sy[i-1].end)||x.text!==s.slice(x.start,x.end)))return null;
 return {sy,g:sy.map(x=>[x.start,x.end]),e,featureMap:null};
}
function feat(s,a,t){if(!a.featureMap)a.featureMap=new Map([...features(s)].map(x=>[x.t,x.f.slice(0,31)]));return a.featureMap.get(t)}
const textbin=n=>n<40?0:n<80?1:n<160?2:3,runbin=n=>n<24?0:n<48?1:2,unitbin=n=>n<=2?0:n<=4?1:2,terminal=c=>C.test(c)?'C':V.test(c)?'V':'O',initial=c=>C.test(c)?'C':pre.test(c)?'PRE':'O';
const key=(j,len,runlen,L,R)=>[j,textbin(len),runbin(runlen),unitbin(L.text.length),unitbin(R.text.length),terminal(L.text.at(-1)),initial(R.text[0])].join('/');
const parts=[0,1].map(()=>({rows:0,roots:new Set(),wholeRows:0,singleSpaces:0,survived:0,pos:new Map(),controls:new Map(),controlCount:0,controlRoots:new Set(),posMinFail:0,posGeometryFail:0,posEdgeFail:0})),fitTexts=[],diag=[];
function addControl(p,k,o){if(!p.controls.has(k))p.controls.set(k,[]);p.controls.get(k).push(o);p.controlCount++;p.controlRoots.add(o.root)}
let row=-1,skipped=0;
for await (const l of readline.createInterface({input:fs.createReadStream(P+'v13-private.jsonl'),crlfDelay:Infinity})){
 row++;if(old.has(roots[row])){skipped++;continue}
 const r=JSON.parse(l),root=roots[row],j=fold[row],q=held(root)?1:0,p=parts[q];if(r.partition!=='train')throw Error('nontrain');p.rows++;p.roots.add(root);
 if(!q)fitTexts.push(r.text.normalize('NFC'));else if(![...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length){if(r.tokens.join('')!==r.text)throw Error('diag roundtrip');diag.push(r.tokens)}
 const text=r.text;if(!whole.test(text)||/[ฯๆ]/u.test(text))continue;p.wholeRows++;
 const rs=runs(text),ri=rs.map(x=>x.thai?info(x.text):null);
 for(let k=1;k<rs.length-1;k++){
  const sep=rs[k],L=rs[k-1],R=rs[k+1];if(sep.text!==' '||!L.thai||!R.thai)continue;p.singleSpaces++;
  const a=ri[k-1],b=ri[k+1];if(!a||!b){p.posEdgeFail++;continue}
  if(a.sy.length<3||b.sy.length<3||L.text.length<6||R.text.length<6){p.posMinFail++;continue}
  const s=L.text+R.text,t=L.text.length,c=info(s),expected=[...a.g,...b.g.map(([x,y])=>[x+t,y+t])];
  if(!c||!safe(s,t,c.e)||JSON.stringify(c.g)!==JSON.stringify(expected)){p.posGeometryFail++;continue}
  const f=feat(s,c,t);if(!f||f.length!==31){p.posGeometryFail++;continue}
  p.survived++;const at=sep.start,o={root,j,row,at,key:key(j,text.length-1,s.length,a.sy.at(-1),b.sy[0]),f,h:hex('T428-pos:'+row+':'+at),mh:hex('T428-match:42801:'+row+':'+at)};
  const prev=p.pos.get(root);if(!prev||o.h<prev.h)p.pos.set(root,o);
 }
 for(let k=0;k<rs.length;k++){const run=rs[k],a=ri[k];if(!run.thai||!a)continue;const s=run.text;
  for(let z=3;z<=a.sy.length-3;z++){const t=a.sy[z].start;if(t<6||s.length-t<6||!safe(s,t,a.e))continue;const f=feat(s,a,t);if(!f||f.length!==31)continue;const at=run.start+t;addControl(p,key(j,text.length,s.length,a.sy[z-1],a.sy[z]),{root,j,row,at,f,h:hex('T428-ctrl:42801:'+row+':'+at)})}
 }
}
if(row+1!==roots.length||parts[0].roots.size+parts[1].roots.size!==rem.size||[...parts[0].roots].some(r=>parts[1].roots.has(r)))throw Error('root coverage');
const CROSS=new Set([4,7,8,9,10,11,12,13,16,17,18,19,20]),inc=(m,k,v)=>m.set(k,(m.get(k)||0)+v),max=m=>Math.max(0,...m.values()),order=(a,b)=>a.h.localeCompare(b.h)||a.row-b.row||a.at-b.at;
const outp=parts.map((p,q)=>{const r={partition:q?'diagnostic':'FIT',rows:p.rows,roots:p.roots.size,allowableRows:p.wholeRows,singleSpaces:p.singleSpaces,survived:p.survived,posMinFail:p.posMinFail,posGeometryFail:p.posGeometryFail,posEdgeFail:p.posEdgeFail,positiveRoots:p.pos.size,controlCandidates:p.controlCount,controlRoots:p.controlRoots.size,controlStrata:p.controls.size,selected:0,unmatched:0,zero:0,nonzero:0,l1:0,cross:0};
 const used=new Set(),rootsCount=new Map(),posRoots=new Set(),ctrlRoots=new Set(),fr=[new Set(),new Set(),new Set()],keyCount=new Map();for(const a of p.controls.values())a.sort(order);
 const positives=[...p.pos.values()].sort((a,b)=>a.mh.localeCompare(b.mh)||a.row-b.row||a.at-b.at);
 for(const a of positives){const b=(p.controls.get(a.key)||[]).find(x=>x.root!==a.root&&!used.has(x.root));if(!b){r.unmatched++;continue}used.add(b.root);r.selected++;
  const d=new Map(),n=new Map();for(let k=0;k<31;k++){inc(d,a.f[k],1);inc(d,b.f[k],-1);if(!CROSS.has(k)){inc(n,a.f[k],1);inc(n,b.f[k],-1)}}
  let l1=0,cross=0,sum=0;for(const [id,z]of d){sum+=z;l1+=Math.abs(z);if(!n.get(id))cross+=Math.abs(z)}if(sum!==0)throw Error('feature difference mass');
  if(!l1){r.zero++;continue}r.nonzero++;r.l1+=l1;r.cross+=cross;posRoots.add(a.root);ctrlRoots.add(b.root);for(const x of [a,b]){inc(rootsCount,x.root,1);fr[x.j].add(x.root)}inc(keyCount,a.key,1);
 }
 if(r.survived+r.posMinFail+r.posGeometryFail+r.posEdgeFail!==r.singleSpaces||r.selected+r.unmatched!==r.positiveRoots||r.zero+r.nonzero!==r.selected)throw Error('attrition');
 r.geometryRate=r.survived/Math.max(1,r.singleSpaces);r.matchRate=r.nonzero/Math.max(1,r.positiveRoots);r.distinctRoots=rootsCount.size;r.matchedPositiveRoots=posRoots.size;r.matchedControlRoots=ctrlRoots.size;r.bothRoles=[...posRoots].filter(x=>ctrlRoots.has(x)).length;r.sourceFoldRoots=fr.map(x=>x.size);r.maxRootShare=max(rootsCount)/Math.max(1,r.nonzero);r.maxShapeShare=max(keyCount)/Math.max(1,r.nonzero);r.crossShare=r.cross/Math.max(1,r.l1);r.gates={geometry:r.geometryRate>=.30,match:r.matchRate>=.50,support:r.nonzero>=(q?60:300)&&r.distinctRoots>=(q?50:200)&&r.matchedPositiveRoots>=(q?30:150),source:r.sourceFoldRoots.every(x=>x>=(q?1:50)),dominance:r.maxRootShare<=.05&&r.maxShapeShare<=.15};r.pass=Object.values(r.gates).every(Boolean);return r;
});
const fit=fitTexts.join('\0'),novel=new Map();let long=0,short=0,goldCuts=0;for(const tokens of diag){goldCuts+=tokens.length-1;for(const t of tokens){if(!t.trim())continue;if(t.length<=3)short++;if(t.length>=7&&thai.test(t)){const n=t.normalize('NFC');if(!novel.has(n))novel.set(n,!fit.includes(n));long+=+novel.get(n)}}}
const b={strictRows:diag.length,oov:long,short,goldCuts,pass:diag.length>=200&&long>=100&&short>0&&goldCuts>0};
const out={scope:'original v13 TRAIN prior-source mechanism readiness only, old certificate indices excluded before parse, no model fit/score',priorCertRootCounts:priorCounts,oldUnion:old.size,excludedRows:skipped,remainingRoots:rem.size,exactT417FitRootParity:true,partitions:outp,diagnosticLabelSupport:b,pass:outp.every(x=>x.pass)&&b.pass};
fs.writeFileSync('readiness-aggregate.json',JSON.stringify(out,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(out));
