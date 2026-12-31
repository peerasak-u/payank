import fs from'node:fs';
const R=fs.readFileSync('../t23-refine-data/train.jsonl','utf8').trim().split('\n').map(JSON.parse),P=JSON.parse(fs.readFileSync('partition-private.json')),S=JSON.parse(fs.readFileSync('fit-selection.json'));
const models=[];for(const a of S.arms){const {tokenize}=await import('./package-'+a.arm+'/node-loader.mjs');models.push([a.arm,tokenize])}
const spans=t=>{let a=0,out=new Set;for(const w of t){const b=a+w.length;out.add(a+':'+b);a=b}return out};
const records=[];
for(const g of P.groups.filter(g=>g.fold===1)){
 const correct=Object.fromEntries(models.map(([a])=>[a,0]));let total=0;
 for(const i of g.goldRows){
   const r=R[i],foc=[];let a=0;
   for(const w of r.tokens){const b=a+w.length;if(w===g.target)foc.push(a+':'+b);a=b}
   for(const [id,predict]of models){const s=spans(predict(r.text));for(const p of foc)correct[id]+=+s.has(p)}
   total+=foc.length;
 }records.push({total,correct})
}
let x=13579;const rng=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296};
const contrasts=[];
for(const [a,b]of [['pseudo41','replay41'],['pseudo41','base41'],['replay41','base41']]){
 const obs=records.reduce((acc,r)=>acc+r.correct[a]-r.correct[b],0)/records.reduce((acc,r)=>acc+r.total,0);
 const draws=[];for(let t=0;t<10000;t++){let den=0,num=0;for(let j=0;j<records.length;j++){const r=records[Math.floor(rng()*records.length)];den+=r.total;num+=r.correct[a]-r.correct[b]}draws.push(num/den)}
 draws.sort((x,y)=>x-y);contrasts.push({a,b,observedRecallDifference:obs,lower95:draws[250],upper95:draws[9750]});
}
fs.writeFileSync('family-bootstrap-aggregate.json',JSON.stringify({method:'10,000 paired bootstrap draws with lexical family resampling; exploratory percentile CI',families:records.length,contrasts},null,2));console.log(JSON.stringify(contrasts));
