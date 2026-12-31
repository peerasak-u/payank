import fs from 'node:fs';import{createHash}from'node:crypto';const key=(r,run)=>createHash('sha256').update(JSON.stringify([r.source,r.text,run.start,run.end,run.text])).digest('hex');import {syllableFeatures,windows,F,O,legal,runs} from './syllable-features.mjs';import{uncertainCuts,WEAK}from'./weak-mask.mjs';
const D='data';
for(const name of ['train','dev']){const rows=fs.readFileSync(D+'/'+name+'.jsonl','utf8').trim().split('\n').map(JSON.parse),names=['x.bin','local.bin','y.bin','mask.bin','length.bin','index.jsonl','runs.jsonl'],files=names.map(n=>fs.openSync(D+'/'+name+'.'+n,'w'));
 let offset=0,id=0,wins=0,total=0;
 for(const r of rows){let off=0,gold=new Set([0]);for(const t of r.tokens){off+=t.length;gold.add(off)}for(const run of runs(r.text)){if(!run.thai||run.text.length<2)continue;const s=run.text,g=[0];for(let i=1;i<s.length;i++)if(gold.has(run.start+i))g.push(i);g.push(s.length);const gmap=new Map;for(let j=1;j<g.length;j++)gmap.set(g[j-1],g[j]-g[j-1]);const amb=name==='train'&&WEAK.has(r.source)?uncertainCuts(s,gold,run.start):new Set(),{sy,x,local}=syllableFeatures(s);if(name==='train'&&r.verifiedCuts)for(const i of r.verifiedCuts)if(i>run.start&&i<run.end)amb.delete(i-run.start);
 fs.writeSync(files[6],JSON.stringify({runId:id,n:s.length,gold:g,source:r.source,runKey:key(r,run),sy:sy.map(z=>[z.start,z.end])})+'\n');
 for(const w of windows(sy.length)){const n=w.end-w.start,fx=x.subarray(w.start*F,w.end*F),lc=local.subarray(w.start*O*2,w.end*O*2),y=new Uint8Array(n*O),mask=new Uint8Array(n*O),lt=new Uint8Array(n).fill(255);
 for(let j=0;j<n;j++){const i=w.start+j,u=sy[i];if(i>=w.lo&&i<w.hi){for(let a=u.start;a<u.end;a++){const k=j*O+a-u.start;y[k]=gold.has(run.start+a)?1:0;mask[k]=a>0&&legal(s,a)&&!amb.has(a)?1:0}if(gmap.has(u.start)&&(u.start===0||mask[j*O]))lt[j]=Math.min(25,gmap.get(u.start))-1}}
 for(const [k,b] of [[0,Buffer.from(fx.buffer,fx.byteOffset,fx.byteLength)],[1,Buffer.from(lc.buffer,lc.byteOffset,lc.byteLength)],[2,y],[3,mask],[4,lt]])fs.writeSync(files[k],Buffer.from(b));
 fs.writeSync(files[5],JSON.stringify({offset,length:n,pad:w.pad,runId:id,start:w.start,lo:w.lo,hi:w.hi,weight:r.weight,source:r.source})+'\n');offset+=n;wins++;total+=n}id++}}
 for(const f of files)fs.closeSync(f);console.log(name,rows.length,id,wins,total);
}
