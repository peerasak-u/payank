import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').filter(Boolean).map(JSON.parse);
const rows=read('../rebuild/v13-private.jsonl'),fold=JSON.parse(fs.readFileSync('../rebuild/row-folds-private.json')),roots=JSON.parse(fs.readFileSync('../rebuild/group-roots-private.json'));
const extra=['../T330-natural-manual-short/accepted-private.jsonl','../T338-natural-train-extended/accepted-private.jsonl','accepted-private.jsonl'].flatMap(read).map(r=>r.text.normalize('NFC')).join('\0');
const comp=[0,1,2].map(k=>rows.filter((_,i)=>fold[i]!==k).map(x=>x.text.normalize('NFC')).join('\0'));
const a=['natural','repeat','new'],models=await Promise.all(a.map(async a=>Promise.all([0,1,2].map(k=>import('./packages/rounded-'+a+'-f'+k+'/runtime.mjs')))));
function spans(tokens){let at=0,out=[];for(const t of tokens){if(t.trim())out.push([at+':'+(at+t.length),t]);at+=t.length}return out;}
const thai=/^[ก-ฮะ-ฺเ-๎]+$/u,g={};
for(let i=0;i<rows.length;i++){const r=rows[i];if([...(r.maskPositions||[]),...(r.shortMaskPositions||[]),...(r.longMaskPositions||[])].length)continue;const k=fold[i],eligible=spans(r.tokens).filter(([_,t])=>t.length>=7&&thai.test(t)&&!comp[k].includes(t.normalize('NFC')));if(!eligible.length)continue;
 const q=g[roots[i]]??=a.map(()=>[[0,0],[0,0]]);
 for(let ai=0;ai<a.length;ai++){const tok=models[ai][k].tokenize(r.text);if(tok.join('')!==r.text)throw Error('roundtrip');const pred=new Set(spans(tok).map(x=>x[0]));for(const [pos,t] of eligible){const j=extra.includes(t.normalize('NFC'))?1:0;q[ai][j][0]+=+pred.has(pos);q[ai][j][1]++;}}
}
fs.writeFileSync('oov-secondary-counts-private.json',JSON.stringify(g));
