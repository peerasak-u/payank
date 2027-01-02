// Standalone multi-dot initial shape only, no literal lexical identity.
export function initialSpans(text){
 const re=/(?:^|(?<=\s))(?:[ก-ฮ]{1,2}\.){2,4}(?=$|\s)/gu;
 return [...text.matchAll(re)].map(x=>[x.index,x.index+x[0].length]);
}
export function protectInitials(text,tokens){
 if(!text.includes('.'))return tokens;
 const spans=initialSpans(text);if(!spans.length)return tokens;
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
