import fs from 'node:fs';
const source=fs.readFileSync('../T342-seed-soup/runtime-rounded/runtime.mjs','utf8');
function replaceOnce(s,a,b){if(s.split(a).length!==2)throw Error('instrument anchor '+a);return s.replace(a,b)}
let x=replaceOnce(source,'function Q(e,t){','let tracePre=[],traceProposals=[],traceChosen=[];function Q(e,t){');
x=replaceOnce(x,'let r=[];for(let l of function(e){','tracePre=[];traceProposals=[];traceChosen=[];let r=[];for(let l of function(e){');
x=replaceOnce(x,'return/[.ฯ]/u.test(t)?function(e){','tracePre=r.slice();return/[.ฯ]/u.test(t)?function(e){');
x=replaceOnce(x,'let r=new Map;for(let e=0;e<t.length;e++){let l=t[e],a=n[e];','traceProposals=t.map((c,k)=>({start:c.start,end:c.end,i:c.i,j:c.j,p:n[k]}));let r=new Map;for(let e=0;e<t.length;e++){let l=t[e],a=n[e];');
x=replaceOnce(x,'n?(l.push(e.slice(t,n.j).join("")),t=n.j):l.push(e[t++])','n?(traceChosen.push({start:n.start,end:n.end,i:n.i,j:n.j,p:n.p}),l.push(e.slice(t,n.j).join("")),t=n.j):l.push(e[t++])');
x=replaceOnce(x,'export{Q as createModel,T as tokenize};','function trace(m,t){const tokens=m.tokenize(t);return {tokens,pre:tracePre,proposals:traceProposals,chosen:traceChosen}}export{Q as createModel,T as tokenize,trace};');
fs.mkdirSync('instrumented',{recursive:true});fs.copyFileSync('../T342-seed-soup/runtime-rounded/abbr-model.br','instrumented/abbr-model.br');fs.writeFileSync('instrumented/runtime.mjs',x);
