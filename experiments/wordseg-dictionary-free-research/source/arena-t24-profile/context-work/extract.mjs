import fs from'node:fs';import{runs}from'../package/base/syllable-features.mjs';import{extract}from'./feature.mjs';
const load=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),train=load('../quality-t22-targeted/train.jsonl'),freq=new Map;
for(const r of train)for(const t of r.tokens||[])freq.set(t,(freq.get(t)||0)+1);
for(const [g,rows,features] of [[0,train,load('train-profile.jsonl')],[1,load('../t18-repair-data/dev.jsonl'),load('dev-profile.jsonl')]]){
 let prev=-1,map,words,out=fs.createWriteStream(g===0?'context-work/train.jsonl':'context-work/dev.jsonl');
 for(const f of features){
  if(f.row!==prev){prev=f.row;const r=rows[prev];map=new Map;for(const q of runs(r.text))if(q.thai)for(const [t,a] of extract(q.text))map.set(q.start+t,a);
  let p=0;words=r.tokens.map(t=>{const a=p;p+=t.length;return{a,b:p,t}})}
  const w=words.find(w=>w.a<=f.t&&f.t<w.b),c=freq.get(w?.t)||0;
  const weight=g===0?(c<=2?3:c<=5?2:1):1;
  const a=map.get(f.t);if(!a)throw Error('alignment');out.write(JSON.stringify({row:f.row,t:f.t,score:f.score,y:f.y,weight,a})+'\n')
 }out.end();console.log(g,features.length)
}
