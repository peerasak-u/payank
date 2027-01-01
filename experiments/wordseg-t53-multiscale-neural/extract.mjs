import fs from'node:fs';import{fillFeatures}from'./neural-features.mjs';
const R=process.env.PAYANK_WORKDIR||process.cwd(),B=process.env.T52_WORKDIR,base=R+'/arena-t25-nodict-contrast/package/base',read=f=>fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse);
const{runs,syllableFeatures}=await import(base+'/syllable-features.mjs');const raw=fs.readFileSync('targets-private.f32'),data=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4),rows=read(R+'/quality-t23-refine/train.jsonl'),pseudo=read(B+'/pseudo-private.jsonl');const groups=new Map;let cursor=0,count=0;
function group(pad){if(!groups.has(pad))groups.set(pad,{x:fs.openSync('train-'+pad+'-x.u16','w'),y:fs.openSync('train-'+pad+'-y.f32','w'),w:fs.openSync('train-'+pad+'-w.f32','w'),n:0});return groups.get(pad)}
while(cursor<data.length){const id=data[cursor],r=id>=40000?pseudo[id-40000]:rows[id];const ps=new Map;while(cursor<data.length&&data[cursor]===id){ps.set(data[cursor+1],data.slice(cursor+2,cursor+7));cursor+=7}
 const reviewed=id<40000&&!!(r.qualityReviewed||r.source.startsWith('authored-')||r.source.includes('reviewed')),wt=id>=40000?.85:(r.weight||1)*(reviewed?1.3:.7);
 for(const q of runs(r.text)){if(!q.thai||q.text.length<2)continue;const n=q.text.length,sf=syllableFeatures(q.text),F=fillFeatures(q.text,sf,new Uint16Array(n*5));for(let lo=0;lo<n;lo+=64){const hi=Math.min(n,lo+64),a=Math.max(0,lo-16),b=Math.min(n,hi+16),pad=Math.ceil((b-a)/16)*16;const x=new Uint16Array(pad*5),y=new Float32Array(pad*6);x.set(F.subarray(a*5,b*5));let active=0;
  for(let t=lo;t<hi;t++){const v=ps.get(q.start+t);if(!v)continue;const off=(t-a)*6;y[off]=1;y.set(v,off+1);active++;count++}
  if(!active)continue;const g=group(pad);fs.writeSync(g.x,Buffer.from(x.buffer));fs.writeSync(g.y,Buffer.from(y.buffer));const w=new Float32Array([wt,+reviewed,+(id>=40000)]);fs.writeSync(g.w,Buffer.from(w.buffer));g.n++
 }}}
if(count!==data.length/7)throw Error('alignment '+count+' '+data.length/7);
let summary={positions:count,groups:{}};for(const[k,g]of groups){for(const f of ['x','y','w'])fs.closeSync(g[f]);summary.groups[k]=g.n}fs.writeFileSync('data-aggregate.json',JSON.stringify(summary,null,2));console.log(summary)
