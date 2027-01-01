import fs from 'node:fs';import {createModel} from '../rebuild/packages/b20-6101-ep4/runtime.mjs';
const rows=fs.readFileSync('../rebuild/v13-private.jsonl','utf8').trim().split('\n').map(JSON.parse),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json'));
const norm=t=>t.normalize('NFC'),train=[0,1,2].map(k=>{const a=rows.filter((_,i)=>fold[i]!==k);return {words:new Set(a.flatMap(r=>r.tokens.map(norm))),raw:a.map(r=>norm(r.text)).join('\0'),cache:new Map()}});
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
function rawOov(k,t){const q=train[k];t=norm(t);if(!q.cache.has(t))q.cache.set(t,!q.raw.includes(t));return q.cache.get(t)}
function m(k,s){let f='../T278-nested-distill-oof/weighted-f'+k+'-s'+s+'-ep4',raw=fs.readFileSync(f+'.bin'),lev=new Int8Array(raw.buffer,raw.byteOffset,8),cfg=JSON.parse(fs.readFileSync(f+'.json'));cfg.threshold=-.3;return createModel(cfg,Int8Array.from(raw.subarray(8),i=>lev[i]))}
const seeds=[6101,7103],models=seeds.map(s=>[0,1,2].map(k=>m(k,s)));
const metrics=seeds.map(seed=>({seed,bothKnown:0,leftKnown:0,rightKnown:0,neitherKnown:0,total:0,cutMarginBins:[0,0,0,0],shape:{tone:0,thanthakhat:0,indic:0,other:0},length:{'7-8':0,'9-12':0,'13+':0}}));
let n=0;for(let i=0;i<rows.length;i++){
 const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;n++;const k=fold[i],g=[];let off=0;
 for(const t of r.tokens){let a=off;off+=t.length;if(t.length>=7&&thai.test(t)&&rawOov(k,t))g.push([a,off,t])}
 for(let si=0;si<seeds.length;si++){
  const p=models[si][k].tokenize(r.text),cuts=new Set([0]);let at=0;for(const t of p){at+=t.length;cuts.add(at)}
  const q=metrics[si];
  for(const [a,b,t]of g){if(!cuts.has(a)||!cuts.has(b))continue;const int=[];for(let j=a+1;j<b;j++)if(cuts.has(j))int.push(j);if(int.length!==1)continue;
   const j=int[0],l=norm(r.text.slice(a,j)),rr=norm(r.text.slice(j,b));const left=train[k].words.has(l),right=train[k].words.has(rr);
   q.total++;q[left?(right?'bothKnown':'leftKnown'):(right?'rightKnown':'neitherKnown')]++;
   // overlapping tags, not etymology truth
   if(/[่้๊๋]/u.test(t))q.shape.tone++;if(/์/u.test(t))q.shape.thanthakhat++;if(/[ฤฦศษฐฑฒณญฎฏ]/u.test(t))q.shape.indic++;if(!/[่้๊๋์ฤฦศษฐฑฒณญฎฏ]/u.test(t))q.shape.other++;
   q.length[t.length<=8?'7-8':t.length<=12?'9-12':'13+']++;
  }
 }
}
for(const q of metrics){delete q.cutMarginBins;if(q.total!==q.bothKnown+q.leftKnown+q.rightKnown+q.neitherKnown)throw Error('sum')}
const result={scope:'Descriptive only. Strict grouped own-source OOF baseline exactly-one-extra-cut long raw OOV spans; known means exact gold token seen in each fold training complement. Orthographic tags overlap; no etymology claim. No official/retired data, no raw rows exported.',rows:n,metrics};fs.writeFileSync('aggregate.json',JSON.stringify(result,null,2)+'\n');console.log(result);
