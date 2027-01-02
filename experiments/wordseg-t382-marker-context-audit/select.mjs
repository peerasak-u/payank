import fs from 'node:fs';import{createModel,trace}from '../T380-initial-stage-attribution/instrumented/runtime.mjs';import{routeArcs,reachable}from '../T381-marker-premerge-routing/route.mjs';
const A='../T381-marker-premerge-routing/',rows=fs.readFileSync(A+'eligible-exact-private.jsonl','utf8').trim().split('\n').map(JSON.parse),mapping=JSON.parse(fs.readFileSync('../T373-paired-marker-margin/pair-folds-private.json'));
const models=[0,1,2].map(k=>{const f='../T342-seed-soup/rounded-new-f'+k,b=fs.readFileSync(f+'-weights-private.bin'),c=JSON.parse(fs.readFileSync(f+'-config.json')),w=new Int8Array(b.buffer,b.byteOffset,b.length),G=fs.readFileSync(A+'fold'+k+'-gate-private.bin');return{traced:createModel(c,w),cfg:{scale:G.readFloatLE(1024),bias:G.readFloatLE(1028)},w:new Int8Array(G.buffer,G.byteOffset,1024)}});
function has(t,a,b){let at=0;for(const x of t){if(at===a&&at+x.length===b)return true;at+=x.length}return false}
const errors=[],totals={};
for(const r of rows){const k=mapping[r.pool+':'+r.cohort+':'+r.pairFamily],m=models[k],a=r.targetStart,b=r.targetEnd,y=+r.targetWhole,t=r.text,z=trace(m.traced,t),o=routeArcs(t,z,m.cfg,m.w),base=+has(z.tokens,a,b),post=+has(o.tokens,a,b),pl=o.plans.find(x=>x.a===a&&x.b===b),can=reachable(z,t,a,b);
 const cls=y?'positive':'negative',status=base===y?'base-correct':'base-error';const key=cls+'|'+status;totals[key]??={all:0,reachable:0,finalError:0};totals[key].all++;totals[key].reachable+=can;totals[key].finalError+=post!==y;
 if(post!==y)errors.push({id:r.id,y,pool:r.pool,k,base,post,reachable:can,route:pl?.kind??'native',prefix:t.slice(0,Math.max(0,a-12)),localLeft:t.slice(Math.max(0,a-12),a),shape:'[TARGET]',localRight:t.slice(b,b+12),suffix:t.slice(b+12)});
}
errors.sort((a,b)=>b.y-a.y||a.pool.localeCompare(b.pool)||a.k-b.k||a.id.localeCompare(b.id));
fs.writeFileSync('errors-private.jsonl',errors.map(x=>JSON.stringify(x)).join('\n')+'\n');
fs.writeFileSync('inventory-aggregate.json',JSON.stringify({totals,errors:errors.length},null,2)+'\n');
console.log(totals);for(let[i,r]of errors.entries())console.log(i,r.y?'POS':'NEG',r.base?'whole':'split',r.route,r.prefix+'⟨'+r.localLeft+' [TARGET] '+r.localRight+'⟩'+r.suffix);
