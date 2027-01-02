import fs from 'node:fs';import {brotliCompressSync,constants} from 'node:zlib';
const runtime=fs.readFileSync('../T380-initial-stage-attribution/instrumented/runtime.mjs','utf8');
const base=fs.readFileSync('../T358-dotted-initial-shape/shape.mjs','utf8').split('export function protectInitials')[0].replace('export function','function');
const fe=fs.readFileSync('../T371-context-initial-gate/features.mjs','utf8').replace(/export /g,'');
const route=fs.readFileSync('route.mjs','utf8').replace(/^import.*;$/gm,'').replace(/export /g,'');
const wrap='\nimport{readFileSync as initRead}from"node:fs";const gateAsset=initRead(new URL("./marker-gate.bin",import.meta.url));if(gateAsset.length!==1032)throw Error("gate byte size");const gateView=new DataView(gateAsset.buffer,gateAsset.byteOffset,gateAsset.byteLength),gateConfig={scale:gateView.getFloat32(1024,true),bias:gateView.getFloat32(1028,true)},gateWeight=new Int8Array(gateAsset.buffer,gateAsset.byteOffset,1024);function Q2(cfg,w){const m=Q(cfg,w);return{boundary:m.boundary,tokenize:t=>routeArcs(t,trace(m,t),gateConfig,gateWeight).tokens}}\n';
if(!runtime.includes('I=Q(JSON.parse')||!runtime.includes('export{Q as createModel,T as tokenize,trace}'))throw Error('native runtime');
const edited=runtime.replace('I=Q(JSON.parse','I=Q2(JSON.parse').replace('export{Q as createModel,T as tokenize,trace}',base+'\n'+fe+'\n'+route+'\n'+wrap+'export{Q2 as createModel,T as tokenize}');
const br=brotliCompressSync(edited.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}});
const sizes=[];
for(let k=0;k<3;k++){
 const dir='packages/f'+k,plain='plain/f'+k,base='../T342-seed-soup/packages/rounded-new-f'+k;
 fs.cpSync(base,dir,{recursive:true});fs.writeFileSync(dir+'/runtime.br',br);fs.copyFileSync('fold'+k+'-gate-private.bin',dir+'/marker-gate.bin');
 fs.cpSync(dir,plain,{recursive:true});fs.writeFileSync(plain+'/runtime.mjs',edited);fs.unlinkSync(plain+'/runtime.br');
 const size=f=>fs.readdirSync(f).reduce((s,p)=>s+fs.statSync(f+'/'+p).size,0);
 sizes.push({fold:k,baseBytes:size(base),newBytes:size(dir),delta:size(dir)-size(base),newRuntimeBr:br.length,gateBytes:1032});
}
fs.writeFileSync('package-aggregate.json',JSON.stringify(sizes,null,2)+'\n');console.log(sizes)
