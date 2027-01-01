import fs from'node:fs';import readline from'node:readline';import{makeCNN}from'./cnn.mjs';
const arms=['ungated6101','gated6101','ungated7103','gated7103'],models={},stats={};for(const id of arms){let q=JSON.parse(fs.readFileSync(id+'.json'));models[id]={q,cnn:makeCNN(q,fs.readFileSync(id+'.bin'))};stats[id]={n:0,correct:0,baseCorrect:0,flips:0}}
for await(const l of readline.createInterface({input:fs.createReadStream('train-runs-private.jsonl'),crlfDelay:Infinity})){const r=JSON.parse(l);
for(const id of arms){const {q,cnn}=models[id],s=stats[id],d=cnn.delta(r.x);for(let t=0;t<r.y.length;t++){if(r.y[t]<0)continue;const b=r.b[t],z=b+(q.gate===null||Math.abs(b)<=q.gate?d[t]:0);s.n++;s.correct+=+(+(z>0)===r.y[t]);s.baseCorrect+=+(+(b>0)===r.y[t]);s.flips+=+(z>0!==b>0)}}
}
const expected=JSON.parse(fs.readFileSync('train-aggregate.json'));
for(const id of arms){const s=stats[id],e=expected[id].int8Train;s.accuracy=s.correct/s.n;s.baseAccuracy=s.baseCorrect/s.n;s.deltaAccuracy=s.accuracy-e.accuracy;s.deltaFlips=s.flips-e.flips;if(s.n!==e.n||Math.abs(s.correct-Math.round(e.accuracy*e.n))>2||Math.abs(s.deltaFlips)>2)throw Error('numpy/js numerical disagreement '+id+' '+JSON.stringify({s,e}))}
fs.writeFileSync('train-parity-aggregate.json',JSON.stringify(stats,null,2)+'\n');console.log(stats)
