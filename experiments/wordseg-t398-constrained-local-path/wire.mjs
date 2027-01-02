import fs from'node:fs';import{brotliCompressSync,constants}from'node:zlib';import crypto from'node:crypto';
const root=process.argv[2]||'synthetic-packages',base=fs.readFileSync('../T342-seed-soup/runtime-rounded/runtime.mjs','utf8');
let body=fs.readFileSync('local.mjs','utf8').replace(/export /g,'');body=body.slice(0,body.indexOf('function enumerate('))+body.slice(body.indexOf('function lex('));
const pre='const __payankLocal=(()=>{'+body+'\nreturn {decode};})();\n';
const a='tokenize:function(t){let r=[];',b='let t=n.boundary(l.text),a=0;';
if(base.split(a).length!==2||base.split(b).length!==2)throw Error('runtime hook');
const src=pre+base.replace(a,'tokenize:function(t){const __allow=!/[.ฯ]/u.test(t);let r=[];').replace(b,b+'if(__allow&&e.head){const d=e.head,cut=new Set(__payankLocal.decode(t,l.text,d.weights,d.meanL,d.meanR));for(let p=1;p<t.length;p++)if(Number.isFinite(t[p])&&(t[p]>e.threshold)!==cut.has(p))t[p]=e.threshold+(cut.has(p)?1:-1);}');
const compress=s=>brotliCompressSync(s.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}});
const bc=compress(base),hc=compress(src),out={},bytes=d=>fs.readdirSync(d).reduce((v,n)=>v+fs.statSync(d+'/'+n).size,0);
for(const tag of fs.readdirSync(root)){
 const d=root+'/'+tag,mode=tag.split('-').at(-1);fs.writeFileSync(d+'/runtime.br',mode==='base'?bc:hc);
 out[tag]={bytes:bytes(d),manifest:Object.fromEntries(fs.readdirSync(d).map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(d+'/'+n)).digest('hex')]))};
}
for(const tag of Object.keys(out)){const b=tag.replace(/-outer\d+-candidate$/,'-base').replace(/-(constrained|unconstrained)$/,'-base');out[tag].addedBytes=out[tag].bytes-out[b].bytes}
fs.writeFileSync(root+'-aggregate.json',JSON.stringify({scope:'Actual compact packaged base and nonzero synthetic/runtime integrated, no extrapolation.',packages:out},null,2)+'\n');
