const pattern=/\s+|[\p{L}\p{M}][\p{L}\p{M}\p{N}]*(?:[-_'’][\p{L}\p{M}\p{N}]+)*|\p{N}+(?:[.,:/-]\p{N}+)*(?:[\p{L}\p{M}][\p{L}\p{M}\p{N}]*)?|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|./gsu;
export const other=s=>s.match(pattern)||[];
