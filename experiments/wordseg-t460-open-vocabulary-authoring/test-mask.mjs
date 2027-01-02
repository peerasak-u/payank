import assert from'node:assert/strict';import{localMask}from'./mask-short.mjs';
const f=(p,d)=>[...localMask(p,new Set(d))].sort((a,b)=>a-b);
assert.deepEqual(f([1,3,5,7,9],[5]),[3,5,7]);
assert.deepEqual(f([1,3,5,7,9],[4]),[1,3,5,7]);
assert.deepEqual(f([1,3,5,7,9],[2,8]),[1,3,5,7,9]);
assert.deepEqual(f([1,3,5],[1]),[1,3]);
assert.deepEqual(f([1,3,5],[5]),[3,5]);
assert.deepEqual(f([1,3,5],[100]),[3,5]);
assert.deepEqual(f([], [3]),[]);
assert.deepEqual(f([1,3,5],[]),[]);
assert.deepEqual(f([4],[4]),[4]);
for(let n=1;n<=20;n++){const p=Array.from({length:n},(_,i)=>i*3+1);for(let q=1;q<=p.at(-1)+2;q++){const z=localMask(p,new Set([q])),best=Math.min(...p.map(x=>Math.abs(x-q)));for(const v of p.filter(x=>Math.abs(x-q)===best))assert(z.has(v));assert([...z].every(x=>p.includes(x)));}}
console.log('9 mask fixtures plus exhaustive nearest/tie containment pass')
