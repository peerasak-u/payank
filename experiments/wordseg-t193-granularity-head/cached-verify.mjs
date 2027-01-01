import fs from'node:fs';import readline from'node:readline';import{pathToFileURL}from'node:url';import path from'node:path';
const P=process.cwd(),W=path.dirname(P),R=process.env.PAYANK_WORKDIR||'/tmp/payank-next';
const src=['payank-t121-active-growth/clean-train-private.jsonl','payank-t157-natural-train/train-new-private.jsonl','payank-t164-social-raw/train-new-private.jsonl'];
const {tokenize:ref}=await import(pathToFileURL(W+'/payank-t175-lossless-assets/packages/full-br/node-loader.mjs'));
const models={};for(const h of [4096,8192])models[h]=await import(pathToFileURL(P+'/cached/packages/'+h+'/node-loader.mjs'));
const original={};for(const h of [4096,8192])original[h]=await import(pathToFileURL(P+'/packages/'+h+'/node-loader.mjs'));
const cuts=a=>{let n=0;const b=new Set;for(const t of a){n+=t.length;b.add(n)}return b};
const stats=()=>({rows:0,cachedLongParity:0,shortParity:0,roundtrip:0,nested:0,removed:0,baseNonEGC:0,longNonEGC:0,short:{tp:0,fp:0,fn:0},long:{tp:0,fp:0,fn:0}});
const agg=Object.fromEntries(Object.keys(models).map(k=>[k,stats()]));const speedRows=[];
for(const f of src)for await(const l of readline.createInterface({input:fs.createReadStream(W+'/'+f),crlfDelay:Infinity})){
 if(!l.trim())continue;const x=JSON.parse(l);if(x.partition!=='train')throw Error('not train');const t=x.text,base=ref(t),b=cuts(base),g=cuts(x.longTokens),mask=new Set([...(x.maskPositions||[]),...(x.shortMaskPositions||[]),...(x.longMaskPositions||[])]),legal=new Set([...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(t)].map(z=>z.index));legal.add(t.length);
 for(const h of Object.keys(models)){const a=agg[h],s=models[h].tokenize(t),L=models[h].tokenizeLong(t),c=cuts(L);a.rows++;if(JSON.stringify(L)!==JSON.stringify(original[h].tokenizeLong(t)))throw Error('cached long parity');a.cachedLongParity++;
 if(JSON.stringify(s)!==JSON.stringify(base))throw Error('short parity');a.shortParity++;
 if(L.join('')!==t||s.join('')!==t)throw Error('roundtrip');a.roundtrip++;
 if([...c].some(i=>!b.has(i)))throw Error('nesting');a.nested++;a.removed+=b.size-c.size;
 a.baseNonEGC+=[...b].filter(i=>!legal.has(i)).length;a.longNonEGC+=[...c].filter(i=>!legal.has(i)).length;
 for(const [p,k]of [[b,'short'],[c,'long']]){for(const i of p)if(i<t.length&&!mask.has(i)){if(g.has(i))a[k].tp++;else a[k].fp++}for(const i of g)if(i<t.length&&!mask.has(i)&&!p.has(i))a[k].fn++}
 }
}
for(const a of Object.values(agg))for(const k of ['short','long']){const z=a[k];z.f1=2*z.tp/(2*z.tp+z.fp+z.fn)}
// Timing on fixed old own historical fit only, 100 text rows.
for await(const l of readline.createInterface({input:fs.createReadStream(R+'/t18-repair-data/dev.jsonl'),crlfDelay:Infinity})){const x=JSON.parse(l);if((parseInt(x.textSha256.slice(0,2),16)&1)===0)speedRows.push(x.text);if(speedRows.length===100)break}
const funcs={base:ref,...Object.fromEntries(Object.keys(original).map(k=>[k+'originalLong',original[k].tokenizeLong])),...Object.fromEntries(Object.keys(models).flatMap(k=>[[k+'short',models[k].tokenize],[k+'long',models[k].tokenizeLong]]))};const times={};for(const fn of Object.values(funcs))for(let j=0;j<3;j++)for(const t of speedRows)fn(t);
const keys=Object.keys(funcs);for(let j=0;j<9;j++)for(const k of [...keys.slice(j%keys.length),...keys.slice(0,j%keys.length)]){let s=performance.now();for(const t of speedRows)funcs[k](t);(times[k]??=[]).push(performance.now()-s)}
const med=Object.fromEntries(Object.entries(times).map(([k,v])=>[k,v.sort((a,b)=>a-b)[4]]));
const out={scope:'Own TRAIN raw rows only; masked positions excluded from long boundary diagnostics. Short compared with exact frozen current champion. Timing uses historical fit raw texts only.',agg,warmMedianMs100:med};fs.writeFileSync('cached/runtime-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(out)
