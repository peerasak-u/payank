// Predeclared weak-label uncertainty mask. Only independent lexical knowledge;
// do not choose an alternative label, merely abstain from conflicting teacher labels.
import fs from 'node:fs';import {createLex} from './lex/lookup.mjs';import {legal} from './features.mjs';
const lex=createLex(fs.readFileSync(new URL('lex/words.bloom',import.meta.url)));
export const WEAK=new Set(['wiki','wiki-new','tatoeba','talpco-weakword']);
export function uncertainCuts(s,gold,base){
 const bounds=[0];for(let i=1;i<s.length;i++)if(gold.has(base+i))bounds.push(i);bounds.push(s.length);
 const ambiguous=new Set();
 // Existing two or three teacher tokens jointly form a lexical headword.
 for(let i=0;i<bounds.length-2;i++)for(let k=2;k<=3&&i+k<bounds.length;k++){
  const a=bounds[i],b=bounds[i+k];if(b-a<4||b-a>18||!lex(s,a,b))continue;
  for(let j=i+1;j<i+k;j++)if(legal(s,bounds[j]))ambiguous.add(bounds[j]);
 }
 // Teacher's merged token is not supported by lexical membership, but
 // two independently supported lexical constituents could be a reading.
 for(let i=0;i<bounds.length-1;i++){const a=bounds[i],b=bounds[i+1];if(b-a<4||b-a>18||lex(s,a,b))continue;
  for(let p=a+2;p<=b-2;p++)if(legal(s,p)&&lex(s,a,p)&&lex(s,p,b))ambiguous.add(p)}
 return ambiguous;
}
