import fs from'node:fs';import{createGrammar}from'./markov-runtime.mjs';
const d=JSON.parse(fs.readFileSync(process.argv[2])),q=JSON.parse(fs.readFileSync(0,'utf8')),g=createGrammar(d);
console.log(JSON.stringify([0,1,2].map(o=>q.map(s=>g.scoreSequences(s,o)))));
