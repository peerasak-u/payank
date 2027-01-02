import fs from'node:fs';import z from'node:zlib';
let s=z.brotliDecompressSync(fs.readFileSync('../T342-seed-soup/runtime-rounded/runtime.br')).toString();
const before='return r=Math.imul(r^r>>>16,2146121005)>>>0,r=Math.imul(r^r>>>15,2221713035)>>>0,(r^r>>>16)&L}',after='return r=Math.imul(r^r>>>16,2146121005)>>>0,r=Math.imul(r^r>>>15,2221713035)>>>0,r=(r^r>>>16)&L,r|((signedHash(r,t)>>>31)<<20)}';
if(s.split(before).length!==2||s.split('let n=e=>t[e];').length!==2)throw Error('runtime patch');
s=s.replace('function N(e,t,n=0)','function signedHash(k,j){let r=(k^Math.imul(j+1,0x9e3779b9))>>>0;r=Math.imul(r^r>>>16,0x7feb352d)>>>0;r=Math.imul(r^r>>>15,0x846ca68b)>>>0;return(r^r>>>16)>>>0}function N(e,t,n=0)').replace(before,after).replace('let n=e=>t[e];','let n=e=>(e>>>20?-1:1)*t[e&L];');
fs.writeFileSync('runtime-signed.br',z.brotliCompressSync(s,{params:{[z.constants.BROTLI_PARAM_QUALITY]:11}}),{flag:'wx'});
