import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {featureMatrix,windows,runs,legal} from '../../t2-clean/features.mjs';
import {other} from '../../s12/rules.mjs';
const input='../../arena-review-clean2/clean-dev-expanded.jsonl';
const rows=fs.readFileSync(input,'utf8').trim().split('\n').map(JSON.parse);
const metas=[],win=[],features=[];let total=0,runId=0;
for (const [i,r] of rows.entries()) {
  if(createHash('sha256').update(r.text).digest('hex')!==r.textSha256||r.tokens.join('')!==r.text)throw Error('bad clean row');
  const parts=[];
  for(const x of runs(r.text)) {
    if(!x.thai || x.text.length<2){parts.push({fixed:x.thai?[x.text]:other(x.text,{name:'mixed'})});continue;}
    const n=x.text.length, xx=featureMatrix(x.text,true);parts.push({runId,text:x.text,allowed:Array.from({length:n},(_,k)=>legal(x.text,k)?1:0)});
    for(const w of windows(n)) {
      const mat=new Uint16Array(w.pad*6);mat.set(xx.slice(w.start*6,w.end*6));features.push(Buffer.from(mat.buffer));win.push({runId,n,offset:total,pad:w.pad,start:w.start,lo:w.lo,hi:w.hi});total+=w.pad;
    }
    runId++;
  }
  metas.push({i,source:r.source,sha:r.textSha256,text:r.text,gold:r.tokens,parts,fold:parseInt(r.textSha256.slice(0,2),16)%2});
}
fs.writeFileSync('data/dev.x.bin',Buffer.concat(features));
fs.writeFileSync('data/dev.rows.json',JSON.stringify(metas));
fs.writeFileSync('data/dev.windows.json',JSON.stringify(win));
console.log(JSON.stringify({rows:metas.length,parts:runId,windows:win.length,padded:total,sha:createHash('sha256').update(fs.readFileSync(input)).digest('hex')}));
