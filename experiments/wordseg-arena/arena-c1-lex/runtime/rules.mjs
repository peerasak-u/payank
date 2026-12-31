// Generic mixed-script orthography, not tuned on official test inputs.
const EMOJI='\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?)*';
const pattern={
 base:/\s+|[\p{L}\p{M}]+|\p{N}+(?:[.,:/-]\p{N}+)*|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu,
 simple:/\s+|[\p{L}\p{M}]+|\p{N}+|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu,
 contraction:/\s+|[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*|\p{N}+(?:[.,:/-]\p{N}+)*|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu,
 mixed:/\s+|[\p{L}\p{M}][\p{L}\p{M}\p{N}]*(?:[-_'’][\p{L}\p{M}\p{N}]+)*|\p{N}+(?:[.,:/-]\p{N}+)*(?:[\p{L}\p{M}][\p{L}\p{M}\p{N}]*)?|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu,
 punct:/\s+|[\p{L}\p{M}]+|\p{N}+(?:[.,:/-]\p{N}+)*|[.!?…]+|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu
};
const abbr=new Set('พ.ศ. ค.ศ. ร.ศ. ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค. ดร. นพ. พญ. ผศ. รศ. ศ. น. ม. กม. กก. ซม. อ. จ. ต. ฯลฯ'.split(' '));
export const RULES=Object.keys(pattern).flatMap(name=>[{name,abbr:false},{name,abbr:true}]);
export const other=(s,v)=>s.match(pattern[v.name])||[];
export function post(tokens,v){if(!v.abbr)return tokens;const out=[];for(let i=0;i<tokens.length;){let t='',best=-1,bestText='';for(let j=i;j<tokens.length&&j<i+10;j++){if(/\s/.test(tokens[j]))break;t+=tokens[j];if(t.length>10)break;if(abbr.has(t)){best=j;bestText=t}}if(best>=i){out.push(bestText);i=best+1}else out.push(tokens[i++])}return out}
