const THAI=/^[ก-ฮะ-ฺเ-๎]$/u,MARK=/^[ัิีึืฺุู็่้๊๋์ํ๎]$/u,LEAD=/^[เแโใไ]$/u;
export function hash(s){let x=2166136261;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;return x>>>0}
export function legal(s,i){return i===0||i===s.length||(!MARK.test(s[i])&&!LEAD.test(s[i-1]))}
export function runs(s){const a=[];let start=0;for(let i=1;i<=s.length;i++){if(i===s.length||THAI.test(s[i])!==THAI.test(s[start])){if(i>start)a.push({start,end:i,text:s.slice(start,i),thai:THAI.test(s[start])});start=i}}return a}
