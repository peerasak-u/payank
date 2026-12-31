import {segment as syllables} from './payank/dist/index.js';
const THAI=/^[ก-ฮะ-ฺเ-๎]$/u,MARK=/^[ัิีึืฺุู็่้๊๋์ํ๎]$/u,LEAD=/^[เแโใไ]$/u;
export const MAX=160,STRIDE=112,FEATURES=6,CHAR_N=130,HASH_N=16385,POS_N=10;
export function hash(s){let x=2166136261;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}x^=x>>>16;x=Math.imul(x,0x85ebca6b);x^=x>>>13;return x>>>0}
export function legal(s,i){return i===0||i===s.length||(!MARK.test(s[i])&&!LEAD.test(s[i-1]))}
export function runs(s){const a=[];let start=0;for(let i=1;i<=s.length;i++){if(i===s.length||THAI.test(s[i])!==THAI.test(s[start])){if(i>start)a.push({start,end:i,text:s.slice(start,i),thai:THAI.test(s[start])});start=i}}return a}
export function tokenizeOther(text){return text.match(/\s+|[\p{L}\p{M}]+|\p{N}+(?:[.,:/-]\p{N}+)*|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu)||[]}
const hashed=s=>(hash(s)&16383)+1;
export function featureMatrix(text,withSyllable=true){
 const a=new Uint16Array(text.length*FEATURES),n=text.length;
 let sy=null;if(withSyllable){sy=new Array(n);for(const t of syllables(text,{lexicon:false,context:false})){const id=hashed(t.text);for(let i=t.start;i<t.end;i++)sy[i]=[id,Math.min(9,i-t.start+1),Math.min(9,t.end-i)]}}
 for(let i=0;i<n;i++){
  const at=i*FEATURES,c=text.charCodeAt(i);a[at]=c>=0x0e00&&c<=0x0e7f?c-0x0e00+2:1;
  a[at+1]=hashed('L'+(i<2?'#':'')+text.slice(Math.max(0,i-2),i+1));
  a[at+2]=hashed('R'+text.slice(i,i+3)+(i+3>n?'#':''));
  if(withSyllable){const [id,l,r]=sy[i]||[0,0,0];a[at+3]=id;a[at+4]=l;a[at+5]=r}
 }return a
}
// Long Thai runs have overlapping context. Infer only the center of each
// window: every original character belongs to exactly one scored center.
export function windows(n){
 if(n<=MAX)return [{start:0,end:n,lo:0,hi:n,pad:Math.ceil(n/16)*16}];
 const out=[];for(let lo=0;lo<n;lo+=STRIDE){const hi=Math.min(n,lo+STRIDE),start=Math.max(0,lo-24),end=Math.min(n,hi+24);out.push({start,end,lo,hi,pad:Math.ceil((end-start)/16)*16})}return out
}
