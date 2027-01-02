import fs from 'node:fs';import {spawnSync} from 'node:child_process';import {load,potential,forward} from './teacher.mjs';
let cases=0,gaps=0,max=0,zmax=0;
for(let j=0;j<3;j++){const b=fs.readFileSync('source'+j+'-runs-private.u32'),v=new Uint32Array(b.buffer,b.byteOffset,b.length/4);let p=0;
 for(let ix=0;ix<60;ix++){let n=v[p++],known=v[p++];p+=n-1;const u=[];for(let i=0;i<n;i++){let c=v[p++];u.push([...v.slice(p,p+c)]);p+=c;}
 for(const mode of ['joint','independent'])for(const weight of ['ordinary','robust']){const name=weight+'-'+mode+'-s'+j+'-ep2',m=load(name),a=forward(u.map(f=>potential(m,f)));
 const inp=[m.c.scale,...m.c.bias,n,...u.flatMap(a=>[a.length,...a])].join(' '),r=spawnSync('./verify-teacher',[mode,name+'.bin','fixture'],{input:inp,encoding:'utf8'});if(r.status!==0)throw Error('C++ parity');
 const [Z,...ps]=r.stdout.trim().split(' ').map(Number);if(ps.length!==a.logits.length)throw Error('length');zmax=Math.max(zmax,Math.abs(Z-a.Z));for(let k=0;k<ps.length;k++){max=Math.max(max,Math.abs(ps[k]-1/(1+Math.exp(-a.logits[k]))));gaps++;}cases++;
 }}}
if(max>1e-9||zmax>1e-8)throw Error('actual quantized posterior parity');
console.log(JSON.stringify({actualQuantizedFixtureRuns:cases,gaps,posteriorMax:max,partitionMax:zmax}));
