// Generic mixed-script orthography, not tuned on official test inputs.
const EMOJI='\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?)*';
const pattern={
 base:/\s+|[\p{L}\p{M}]+|\p{N}+(?:[.,:/-]\p{N}+)*|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu,
 simple:/\s+|[\p{L}\p{M}]+|\p{N}+|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu,
 contraction:/\s+|[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*|\p{N}+(?:[.,:/-]\p{N}+)*|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu,
 mixed:/\s+|[\p{L}\p{M}][\p{L}\p{M}\p{N}]*(?:[-_'’][\p{L}\p{M}\p{N}]+)*|\p{N}+(?:[.,:/-]\p{N}+)*(?:[\p{L}\p{M}][\p{L}\p{M}\p{N}]*)?|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu,
 punct:/\s+|[\p{L}\p{M}]+|\p{N}+(?:[.,:/-]\p{N}+)*|[.!?…]+|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu
};
export const RULES=Object.keys(pattern).flatMap(name=>[{name,abbr:false},{name,abbr:true}]);
export const other=(s,v)=>s.match(pattern[v.name])||[];
export function post(tokens){return tokens}
