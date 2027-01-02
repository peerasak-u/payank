import fs from'node:fs';import{createModel}from'../T342-seed-soup/runtime-rounded/runtime.mjs';import{runs}from'../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
const J=p=>JSON.parse(fs.readFileSync(p)),read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').map(JSON.parse),gate=J('annotation-aggregate.json');if(!gate.pass||fs.existsSync('counts-private.json'))throw Error('gate or already scored');
const rows=read('selected-gold-private.jsonl'),models=[{name:'F0',dir:'../T340-natural-distill-frozen',tag:'b20-6101-ep4'},...([6101,7103].map(seed=>({name:String(seed),dir:'../T471-protected-residual-merge',tag:'M-s'+seed+'-ep4'})))];
function cuts(ts){let n=0,c=new Set;for(const t of ts){n+=t.length;c.add(n)}c.delete(n);return c}
const counts={},roots={},checks={roundtrip:0,packedToken:0};
for(const x of models){const b=fs.readFileSync(x.dir+'/'+x.tag+'.bin'),lev=new Int8Array(b.buffer,b.byteOffset,8),w=Int8Array.from(b.subarray(8),i=>lev[i]),cfg=J(x.dir+'/packages/'+x.tag+'/result.json'),m=createModel(cfg,w),p=await import(x.dir+'/packages/'+x.tag+'/runtime.mjs'),all=[0,0,0,0,0,0,0];
 for(const r of rows){const a=m.tokenize(r.text),q=p.tokenize(r.text);if(a.join('')!==r.text||JSON.stringify(a)!==JSON.stringify(q))throw Error('token parity');checks.roundtrip++;checks.packedToken++;const pc=cuts(a),z=new Map;
  for(const run of runs(r.text))if(run.thai){const v=m.boundary(run.text);for(let i=1;i<v.length;i++)if(Number.isFinite(v[i]))z.set(run.start+i,+(v[i]>cfg.threshold));}
  const v=[0,0,0,0,0,0,0];for(const{offset,S}of r.gold){const d=+pc.has(offset);if(!z.has(offset))throw Error('native gap');const n=z.get(offset);v[0]+=d&&S;v[1]+=d&&!S;v[2]+=!d&&S;v[3]+=!d&&!S;v[4]+=n&&S;v[5]+=n&&!S;v[6]+=!n&&S}
  const rr=roots[r.root]??={author:r.author};rr[x.name]=v;for(let i=0;i<v.length;i++)all[i]+=v[i];
 }if(all.slice(0,4).reduce((a,b)=>a+b,0)!==gate.trusted)throw Error('support');counts[x.name]=all;console.log(x.name,all)
}
fs.writeFileSync('counts-private.json',JSON.stringify({counts,roots,checks})+'\n',{flag:'wx'});
