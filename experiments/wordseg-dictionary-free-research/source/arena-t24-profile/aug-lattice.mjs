import fs from'node:fs';import{runs}from'./package/base/syllable-features.mjs';import{lattice}from'./lattice.mjs';
for(const [g,src,feature]of [[0,'../quality-t22-targeted/train.jsonl','train-profile.jsonl'],[1,'../t18-repair-data/dev.jsonl','dev-profile.jsonl']]){
 const rows=fs.readFileSync(src,'utf8').trim().split('\n').map(JSON.parse),features=fs.readFileSync(feature,'utf8').trim().split('\n').map(JSON.parse);
 let prev=-1,map,output=fs.createWriteStream(g===0?'train-lattice.jsonl':'dev-lattice.jsonl');
 for(const f of features){if(f.row!==prev){prev=f.row;map=new Map;for(const r of runs(rows[prev].text)){if(!r.thai)continue;const a=lattice(r.text);for(let i=0;i<a.length;i++)map.set(r.start+i,a[i])}}
  const a=map.get(f.t);if(!a||a.some(x=>!Number.isFinite(x)))throw Error('bad lattice');output.write(JSON.stringify({...f,x:f.x.concat(a)})+'\n');
 }output.end();console.log(g,features.length);
}
