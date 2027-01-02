import fs from 'node:fs';import {brotliCompressSync,constants} from 'node:zlib';import crypto from'node:crypto';
const base=fs.readFileSync('../T342-seed-soup/runtime-rounded/runtime.mjs','utf8');
let body=fs.readFileSync('head.mjs','utf8').replace(/export /g,'');body=body.slice(0,body.indexOf('function lex('))+body.slice(body.indexOf('function decode('));
const pre='const __payankCompatibility=(()=>{'+body+'\nreturn {decode};})();\n';
const a='tokenize:function(t){let r=[];',b='let t=n.boundary(l.text),a=0;';
if(base.split(a).length!==2||base.split(b).length!==2)throw Error('unexpected runtime hook');
const src=pre+base.replace(a,'tokenize:function(t){const __allow=!/[.ฯ]/u.test(t);let r=[];').replace(b,b+'if(__allow&&e.head){const d=e.head,cut=new Set(__payankCompatibility.decode(t,l.text,d.weights,d.meanL,d.meanR,d.mode));for(let p=1;p<t.length;p++)if(Number.isFinite(t[p])&&(t[p]>e.threshold)!==cut.has(p))t[p]=e.threshold+(cut.has(p)?1:-1);}');
const compress=s=>brotliCompressSync(s.replaceAll('import.meta.url','__PAYANK_ASSET_BASE__'),{params:{[constants.BROTLI_PARAM_QUALITY]:11}});
const bytes=d=>fs.readdirSync(d).reduce((v,n)=>v+fs.statSync(d+'/'+n).size,0),out={};
for(const tag of fs.readdirSync('packages')){
 const d='packages/'+tag,mode=tag.split('-').at(-1),text=mode==='base'?base:src;
 fs.writeFileSync(d+'/runtime.br',compress(text));
 const q='plain/'+tag;fs.cpSync(d,q,{recursive:true});fs.unlinkSync(q+'/runtime.br');fs.writeFileSync(q+'/runtime.mjs',text);
 out[tag]={bytes:bytes(d),manifest:Object.fromEntries(fs.readdirSync(d).map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(d+'/'+n)).digest('hex')]))};
}
for(const tag of Object.keys(out)){let b=tag.replace(/-(pair|arc)$/,'-base');out[tag].addedBytes=out[tag].bytes-out[b].bytes}
fs.writeFileSync('package-aggregate.json',JSON.stringify({scope:'Actual compact base packages and integrated pair/arc head source+config bytes.',packages:out},null,2)+'\n');
console.log(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,[v.bytes,v.addedBytes]])));
