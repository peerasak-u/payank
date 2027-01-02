import fs from'node:fs';import{brotliCompressSync,constants}from'node:zlib';
let src=fs.readFileSync('../T380-initial-stage-attribution/instrumented/runtime.mjs','utf8');
function once(a,b){if(src.split(a).length!==2)throw Error('anchor '+a);src=src.replace(a,b)}
once('let tracePre=[],traceProposals=[],traceChosen=[];','let traceOn=false,tracePre=[],traceProposals=[],traceChosen=[];');
once('tracePre=r.slice();','if(traceOn)tracePre=r.slice();');
once('traceProposals=t.map(','if(traceOn)traceProposals=t.map(');
once('traceChosen.push({start:n.start,end:n.end,i:n.i,j:n.j,p:n.p})','traceOn&&traceChosen.push({start:n.start,end:n.end,i:n.i,j:n.j,p:n.p})');
once('function trace(m,t){const tokens=m.tokenize(t);return {tokens,pre:tracePre,proposals:traceProposals,chosen:traceChosen}}','function trace(m,t){traceOn=true;try{const tokens=m.tokenize(t);return{tokens,pre:tracePre,proposals:traceProposals,chosen:traceChosen}}finally{traceOn=false}}');
const s=fs.readFileSync('../T358-dotted-initial-shape/shape.mjs','utf8').split('export function protectInitials')[0].replace('export function','function'),u=fs.readFileSync('../T398-type-pooling-design/unit-features.mjs','utf8').replace(/export /g,''),r=fs.readFileSync('route.mjs','utf8').replace(/^import.*;$/gm,'').replace(/export /g,'');
const wrapper='\nimport{readFileSync as semanticRead}from"node:fs";const asset=semanticRead(new URL("./semantic-heads.bin",import.meta.url));if(asset.length!==3096)throw Error("semantic size");const heads=[0,1,2].map(i=>({w:new Int8Array(asset.buffer,asset.byteOffset+1032*i,1024),scale:asset.readFloatLE(1032*i+1024),bias:asset.readFloatLE(1032*i+1028)}));function Q2(cfg,w){const m=Q(cfg,w);return{boundary:m.boundary,tokenize:t=>initialSpans(t).length?route(t,trace(m,t),heads):m.tokenize(t)}}\n';
once('I=Q(JSON.parse','I=Q2(JSON.parse');once('export{Q as createModel,T as tokenize,trace};',s+'\n'+u+'\n'+r+'\n'+wrapper+'export{Q2 as createModel,T as tokenize};');
const br=brotliCompressSync(src.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}});
const base='../T342-seed-soup/packages/rounded-new-f0';fs.cpSync(base,'package',{recursive:true});fs.writeFileSync('package/runtime.br',br);fs.copyFileSync('synthetic-heads-private.bin','package/semantic-heads.bin');fs.cpSync('package','plain',{recursive:true});fs.writeFileSync('plain/runtime.mjs',src);fs.unlinkSync('plain/runtime.br');
const size=f=>fs.readdirSync(f).reduce((s,p)=>s+fs.statSync(f+'/'+p).size,0);
const out={baseBytes:size(base),newBytes:size('package'),delta:size('package')-size(base),baseRuntimeBr:fs.statSync(base+'/runtime.br').size,newRuntimeBr:br.length,headBytes:3096};
fs.writeFileSync('package-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out)
