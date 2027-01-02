import {initialSpans} from '../T358-dotted-initial-shape/shape.mjs';
import {permit} from './features.mjs';
// Same T358 merge algorithm, simply filter candidate spans through a fixed gate.
// Existing baseline tokens are never split or moved; full candidate endpoints only.
export function gatedInitials(text,tokens,cfg,w){
 if(!text.includes('.'))return tokens;
 const spans=initialSpans(text).filter(([a,b])=>permit(cfg,w,text,a,b));if(!spans.length)return tokens;
 let out=[],at=0,k=0;
 for(let i=0;i<tokens.length;){
  const t=tokens[i],s=spans[k];if(s&&at>=s[1]){k++;continue}
  if(s&&at===s[0]){
    let j=i,end=at;while(j<tokens.length&&end<s[1]){end+=tokens[j].length;j++}
    if(end===s[1]){out.push(tokens.slice(i,j).join(''));i=j;at=end;k++;continue}
  }
  out.push(t);at+=t.length;i++;
 }
 return out;
}
