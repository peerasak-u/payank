// Independent synthetic shipping-chat evaluation. No tuning on these labels.
import fs from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import * as current from "../dist/index.js";
const args=process.argv.slice(2), full=args.includes("--full"), round3=args.includes("--round3"),sealed=args.includes("--sealed");
const dataset=sealed?"round3-sealed-60":round3?"round3-holdout-100":full?"shipping-full-30":"shipping-chat-270";
const input = fs.readFileSync(new URL("./"+dataset+".json",import.meta.url));
const data = JSON.parse(input);
const Thai = /[ก-ฮะ-ฺเ-ไๅ็-๎]/u;
const baselinePath=args.find(arg=>!arg.startsWith("--"));
const base = baselinePath ? await import(pathToFileURL(resolve(baselinePath)).href) : null;
const variants = base ? {baseline:base,current} : {current};
function boundaries(text,tokens){
 let pos=0;
 const result=new Set();
 for(const token of tokens){
  pos+=token.length;
  if(pos<text.length && Thai.test(text[pos-1]) && Thai.test(text[pos]))result.add(pos);
 }
 return result;
}
const groups=Object.keys(variants).map(name=>[name,{all:stats(),categories:{},failures:[],unknownRows:[]}]);
function stats(){return {records:0,exact:0,recognizedExact:0,tp:0,fp:0,fn:0,unknown:0,lossless:0};}
function accumulate(s,p){for(const k of Object.keys(s))s[k]+=p[k];}
function finish(s){
 const precision=s.tp/(s.tp+s.fp||1),recall=s.tp/(s.tp+s.fn||1);
 return {...s,exactRate:s.exact/s.records,precision,recall,f1:2*precision*recall/(precision+recall||1)};
}
const expectedCount=sealed?60:round3?100:full?30:270;
if(data.length!==expectedCount||new Set(data.map(r=>r.id)).size!==expectedCount||new Set(data.map(r=>r.text)).size!==expectedCount)throw Error("Unexpected unique row count");
for(const row of data){
 if(row.syllables.join("")!==row.text)throw Error("Invalid reference "+row.id);
 const gold=boundaries(row.text,row.syllables);
 for(const [name,g] of groups){
  const spans=variants[name].segment(row.text), tokens=spans.map(s=>s.text);
  let at=0;
  const lossless=spans.every(s=>{const valid=s.start===at&&s.text===row.text.slice(s.start,s.end);at=s.end;return valid})&&at===row.text.length;
  const points=boundaries(row.text,tokens);
  const extra=[...points].filter(p=>!gold.has(p)),missing=[...gold].filter(p=>!points.has(p));
  const result={records:1,exact:Number(!extra.length&&!missing.length),recognizedExact:Number(!extra.length&&!missing.length&&spans.every(s=>s.kind!=="unknown")),tp:points.size-extra.length,fp:extra.length,fn:missing.length,unknown:spans.filter(s=>s.kind==="unknown").length,lossless:Number(lossless)};
  accumulate(g.all,result);accumulate(g.categories[row.category]??=stats(),result);
  if(result.unknown)g.unknownRows.push({id:row.id,text:row.text,unknown:spans.filter(s=>s.kind==="unknown")});
  if(!result.exact||!lossless)g.failures.push({id:row.id,category:row.category,text:row.text,expected:row.syllables.join("|"),actual:tokens.join("|"),extra,missing,unknown:result.unknown,lossless});
 }
}
const timing=Object.fromEntries(groups.map(([n])=>[n,[]]));
for(let warm=0;warm<3;warm++)for(const row of data)for(const [name] of groups)variants[name].segment(row.text);
for(let i=0;i<10;i++)for(const row of data)for(const [name] of (i%2?[...groups].reverse():groups)){
 const t=performance.now();variants[name].segment(row.text);timing[name].push(performance.now()-t);
}
const report={dataset,sha256:createHash("sha256").update(input).digest("hex"),node:process.version,variants:{}};
for(const [name,g] of groups){
 const t=timing[name].sort((a,b)=>a-b);
 report.variants[name]={all:finish(g.all),categories:Object.fromEntries(Object.entries(g.categories).map(([k,v])=>[k,finish(v)])),timing:{samples:t.length,medianMs:t[Math.floor(t.length*.5)],p95Ms:t[Math.floor(t.length*.95)]},failures:g.failures,unknownRows:g.unknownRows};
}
console.log(JSON.stringify(report,null,2));
