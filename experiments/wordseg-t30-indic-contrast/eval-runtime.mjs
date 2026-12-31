import fs from'node:fs';import{createHash}from'node:crypto';
const read=p=>fs.readFileSync(p,'utf8').trim().split('\n').map(JSON.parse),json=p=>JSON.parse(fs.readFileSync(p));
const A=json('fit-selection.json'),natural=read('../t18-repair-data/dev.jsonl'),contrast=json('contrast-private.json');
function spans(tokens){let a=0;const out=new Set;for(const t of tokens){const b=a+t.length;if(t.trim())out.add(a+':'+b);a=b}return out}
function naturalScore(tok,fold){
 let a=0,b=0,c=0,n=0,exact=0;const source={};
 for(const r of natural.filter(r=>(parseInt(r.textSha256.slice(0,2),16)%2===0)===(fold==='fit'))){
  const output=tok(r.text);if(output.join('')!==r.text)throw Error('roundtrip');
  const p=spans(output),g=spans(r.tokens);let same=0;for(const k of g)same+=+p.has(k);a+=same;b+=p.size;c+=g.size;n++;exact+=+(same===p.size&&same===g.size);
  const x=source[r.source]??=[0,0,0];x[0]+=same;x[1]+=p.size;x[2]+=g.size;
 }
 const scores=Object.values(source).map(([a,b,c])=>2*a/(b+c));return{rows:n,matched:a,predicted:b,gold:c,micro:2*a/(b+c),macro:scores.reduce((a,b)=>a+b,0)/scores.length,exact};
}
function contrastScore(tok,fold){
 const out={join:{total:0,correctCue:0,exactSpanEligible:0,exactSpan:0},cut:{total:0,correctCue:0,exactSpanEligible:0,exactSpan:0},family:0,familyBothCueAll:0};
 const families={};for(const r of contrast.filter(r=>r.fold===fold)){
  const ps=tok(r.text);if(ps.join('')!==r.text)throw Error('roundtrip');
  let pos=0;const cuts=new Set([0]),pred=new Set;for(const w of ps){pred.add(pos+':'+(pos+w.length));pos+=w.length;cuts.add(pos)}
  const correct=cuts.has(r.cutPosition)===(r.kind==='cut');const x=out[r.kind];x.total++;x.correctCue+=+correct;
  let exact=true;pos=r.start;for(const w of r.tokens){exact&&=pred.has(pos+':'+(pos+w.length));pos+=w.length}
  if(r.spanConfidence==='focal-span'){x.exactSpanEligible++;x.exactSpan+=+exact}
  const f=families[r.family]??={join:[],cut:[]};f[r.kind].push(correct);
 }
 out.family=Object.keys(families).length;out.familyBothCueAll=Object.values(families).filter(f=>f.join.length&&f.cut.length&&f.join.every(Boolean)&&f.cut.every(Boolean)).length;
 out.balancedCue=(out.join.correctCue/out.join.total+out.cut.correctCue/out.cut.total)/2;
 return out;
}
const result=[];
for(const m of A.arms){
 const dir='./package-'+m.arm+'/',manifest=json('frozen-'+m.arm+'.json');let size=0;
 for(const[p,h]of Object.entries(manifest.files)){const b=fs.readFileSync(dir+p);size+=b.length;if(createHash('sha256').update(b).digest('hex')!==h)throw Error('hash')}
 if(size!==manifest.rawBytes)throw Error('size');
 const tok=(await import(dir+'node-loader.mjs')).tokenize;
 const z={arm:m.arm,size,naturalFit:naturalScore(tok,'fit'),naturalHeld:naturalScore(tok,'held'),contrastFit:contrastScore(tok,'fit'),contrastHeld:contrastScore(tok,'held')};result.push(z);console.log(JSON.stringify(z));
}
const ref=(await import('../arena-t25-nodict-contrast/package/node-loader.mjs')).tokenize;
const z={arm:'T25-reference',note:'All authored held/fit signatures absent pinned hard+pseudo used for T25. Standalone strict baseline; not a matched training arm.',naturalFit:naturalScore(ref,'fit'),naturalHeld:naturalScore(ref,'held'),contrastFit:contrastScore(ref,'fit'),contrastHeld:contrastScore(ref,'held')};result.push(z);console.log(JSON.stringify(z));
fs.writeFileSync('runtime-aggregate.json',JSON.stringify(result,null,2))
