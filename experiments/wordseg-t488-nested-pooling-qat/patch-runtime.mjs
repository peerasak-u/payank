import fs from 'node:fs';import z from 'node:zlib';
const d='../T342-seed-soup/runtime-rounded/',plain=fs.readFileSync(d+'runtime.mjs','utf8'),compressed=z.brotliDecompressSync(fs.readFileSync(d+'runtime.br')).toString();
const needle='let A=0,M=0;for(let e=1;e<=5;e++)A=Math.imul(A,16777619)+(t.charCodeAt(l-e)||0)>>>0,M=Math.imul(M,16777619)+(t.charCodeAt(l+e-1)||0)>>>0,O+=n(N(A,21+2*(e-1)))+n(N(M,22+2*(e-1)));';
const source='let A=0,M=0,L0=0,L1=0,R0=0,R1=0;for(let e=1;e<=5;e++){A=Math.imul(A,16777619)+(t.charCodeAt(l-e)||0)>>>0;M=Math.imul(M,16777619)+(t.charCodeAt(l+e-1)||0)>>>0;let ll=n(N(A,21+2*(e-1))),rr=n(N(M,22+2*(e-1)));';
const s=source+'L0=Math.max(L0,ll);L1=Math.min(L1,ll);R0=Math.max(R0,rr);R1=Math.min(R1,rr)}O+=L0+L1+R0+R1;';
const r=source+'if(e%2){L0=Math.max(L0,ll);L1=Math.min(L1,ll)}else{R0=Math.max(R0,ll);R1=Math.min(R1,ll)}if(e===1||e===3){L0=Math.max(L0,rr);L1=Math.min(L1,rr)}else{R0=Math.max(R0,rr);R1=Math.min(R1,rr)}}O+=L0+L1+R0+R1;';
for(const [arm,replacement]of [['D',needle],['R',r],['S',s]]){
 let p=plain,b=compressed;
 if(arm!=='D'){if(p.split(needle).length!==2||b.split(needle).length!==2)throw Error('needle');p=p.replace(needle,replacement);b=b.replace(needle,replacement);}
 fs.mkdirSync('runtime-'+arm,{recursive:true});fs.writeFileSync('runtime-'+arm+'/runtime.mjs',p);fs.copyFileSync(d+'abbr-model.br','runtime-'+arm+'/abbr-model.br');
 if(arm==='D')fs.copyFileSync(d+'runtime.br','runtime-'+arm+'/runtime.br');else fs.writeFileSync('runtime-'+arm+'/runtime.br',z.brotliCompressSync(Buffer.from(b),{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}));
}
