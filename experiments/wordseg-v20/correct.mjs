import fs from 'node:fs';import {createLex} from './lex/lookup.mjs';import {WEAK} from './weak-mask.mjs';
const lex=createLex(fs.readFileSync('lex/words.bloom')),d=JSON.parse(fs.readFileSync('data/compound-lex.json')),p='data/train.jsonl',out=fs.createWriteStream(p+'.tmp');const stats={rows:0,correctedRows:0,merges:0,sources:{},headwords:new Set()};
for(const line of fs.readFileSync(p,'utf8').trim().split('\n')){const r=JSON.parse(line);stats.rows++;if(!WEAK.has(r.source)){out.write(line+'\n');continue}
 const tokens=r.tokens,off=[0];for(const t of tokens)off.push(off.at(-1)+t.length);
 const cand=[];for(let i=0;i<tokens.length;i++)for(let k=2;k<=4&&i+k<=tokens.length;k++){const parts=tokens.slice(i,i+k),w=parts.join(''),g=d[w];if(g&&g.length===parts.length&&g.every((x,j)=>x===parts[j])&&lex(w,0,w.length))cand.push({i,j:i+k,w})}
 const eligible=cand.filter(c=>!cand.some(q=>q!==c&&q.i<c.j&&c.i<q.j));
 if(!eligible.length){out.write(line+'\n');continue}
 let i=0,merged=[],ranges=[];for(const c of eligible){while(i<c.i)merged.push(tokens[i++]);merged.push(c.w);ranges.push({start:off[c.i],end:off[c.j],removed:off.slice(c.i+1,c.j)});i=c.j;stats.merges++;stats.headwords.add(c.w)}
 while(i<tokens.length)merged.push(tokens[i++]);if(merged.join('')!==r.text)throw Error('lossless');
 r.tokens=merged;r.correctedCompoundRanges=ranges;stats.correctedRows++;stats.sources[r.source]=(stats.sources[r.source]||0)+ranges.length;out.write(JSON.stringify(r)+'\n')
}
out.end();await new Promise((res,rej)=>{out.on('finish',res);out.on('error',rej)});fs.renameSync(p+'.tmp',p);
stats.headwords=stats.headwords.size;fs.writeFileSync('data/compound-correction.json',JSON.stringify(stats,null,2));console.log(stats)
