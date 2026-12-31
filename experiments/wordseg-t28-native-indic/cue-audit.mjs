// Post-freeze aggregate diagnostic. Cue groups are orthographic classes, not etymologies.
import fs from 'node:fs';
const p=JSON.parse(fs.readFileSync('partition-private.json')),rows=fs.readFileSync('../t23-refine-data/train.jsonl','utf8').trim().split('\n').map(JSON.parse);
const selection=JSON.parse(fs.readFileSync('fit-selection.json'));
const rows5=['กขคฆง','จฉชฌญ','ฏฐฑฒณ','ตถทธน','ปผพภม'];
const v=new Map;for(let g=0;g<5;g++)for(let k=0;k<5;k++)v.set(rows5[g][k],[g,k]);
function pali(a,b){const x=v.get(a),y=v.get(b);if(!x||!y||x[0]!==y[0])return false;return x[1]===4||x[1]===0&&y[1]<2||x[1]===2&&[2,3].includes(y[1])}
function sans(a,b){return (a==='ส'&&/[ตถทธน]/u.test(b||''))||(a==='ร'&&b==='ร')||(/[ก-ฮ]/u.test(a||'')&&/[รย]/u.test(b||'')&&!/^(?:[กขคตปพ]ร|[กขคปพ]ล|[กขค]ว|ห[งญนมยรลว]|อย)$/u.test(a+b))}
function surface(s){let p=false,z=/[ฆฌญฎฏฐฑฒณธภศษฬฤฦ์ฺ]/u.test(s);for(let k=0;k<s.length-1;k++){p||=pali(s[k],s[k+1]);z||=sans(s[k],s[k+1])}
 return p&&z?'both':p?'pali-compatible-pair':z?'learned-orthography-marker':'no-specific-marker'}
const ratio=(a,b)=>b?a/b:null;
const results=[];
for(const m of selection.arms){
 const tokenize=(await import('./package-'+m.arm+'/node-loader.mjs')).tokenize,groups={};
 const items=new Map;for(const g of p.groups)if(g.fold===1)for(const i of g.goldRows){if(!items.has(i))items.set(i,new Set);items.get(i).add(g.target)}
 for(const i of p.held){
  const r=rows[i],pred=tokenize(r.text),cuts=new Set([0]);let n=0;
  for(const s of pred){n+=s.length;cuts.add(n)}if(n!==r.text.length||pred.join('')!==r.text)throw Error('round trip');
  let a=0;for(const s of r.tokens){let b=a+s.length;
   if(items.get(i)?.has(s)){
    const k=surface(s),z=groups[k]??={occurrences:0,matched:0,internalOverSplit:0,edgeMiss:0};
    let inside=false;for(const c of cuts)if(a<c&&c<b)inside=true;
    const edge=cuts.has(a)&&cuts.has(b);z.occurrences++;z.matched+=+(!inside&&edge);z.internalOverSplit+=+inside;z.edgeMiss+=+(!edge);
   }a=b;
  }
 }
 // Boundary-specific graph cues across held rows (including non-focal areas).
 const pairGroups={};
 for(const i of p.held){
  const r=rows[i],pr=tokenize(r.text),gold=new Set,ps=new Set;let a=0;for(const w of r.tokens){a+=w.length;gold.add(a)}a=0;for(const w of pr){a+=w.length;ps.add(a)}
  for(let t=1;t<r.text.length;t++){
   const x=r.text[t-1],y=r.text[t];if(!/[ก-ฮ]/u.test(x)||!/[ก-ฮ]/u.test(y))continue;
   for(const [k,ok]of [['pali-compatible-pair',pali(x,y)],['sanskrit-associated-pair',sans(x,y)],['none',!pali(x,y)&&!sans(x,y)]]){
    if(!ok)continue;
    const z=pairGroups[k]??={trueCut:0,trueJoin:0,predCutWhenCut:0,predJoinWhenJoin:0};
    if(gold.has(t)){z.trueCut++;z.predCutWhenCut+=+ps.has(t)}else{z.trueJoin++;z.predJoinWhenJoin+=+(!ps.has(t))}
   }
  }
 }
 for(const z of Object.values(groups))z.exactRecall=ratio(z.matched,z.occurrences);
 for(const z of Object.values(pairGroups)){z.cutRecall=ratio(z.predCutWhenCut,z.trueCut);z.joinRecall=ratio(z.predJoinWhenJoin,z.trueJoin)}
 const item={arm:m.arm,groups,pairGroups};results.push(item);console.log(JSON.stringify(item));
}
fs.writeFileSync('cue-aggregate.json',JSON.stringify({explanation:'Orthographic cue groups only, not verified etymology; diagnostic after fit freeze; held target occurrences from 5-character-signature excluded families',results},null,2));
