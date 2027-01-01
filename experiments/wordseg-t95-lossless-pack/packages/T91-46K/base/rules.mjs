const web=String.raw`(?:https?:\/\/|www\.)[A-Za-z0-9](?:[A-Za-z0-9\-._~:/?#\[\]@!$&'()*+,;=%]*[A-Za-z0-9_~/#%=-])?|[A-Za-z0-9.!#$%&'*+\-/=?^_\x60{|}~]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}|[@#][A-Za-z0-9_]+`;
const versions=String.raw`[A-Za-z]{1,8}\p{N}+(?:\.\p{N}+)+(?:[-+][A-Za-z0-9]+(?:[.-][A-Za-z0-9]+)*)?|(?<![\p{L}\p{N}])[+-]\p{N}+(?:[.,:/-]\p{N}+)*(?:[\p{L}\p{M}][\p{L}\p{M}\p{N}]*)?`;
const syntax=String.raw`[A-Za-z]{1,8}(?:\+\+|#)(?=$|\s|[.,!?;:)])`;
const file=String.raw`[A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z][A-Za-z0-9_-]*)+(?![\p{L}\p{N}])`;
const ordinary=String.raw`\s+|[\p{L}\p{M}][\p{L}\p{M}\p{N}]*(?:[-_'’][\p{L}\p{M}\p{N}]+)*|\p{N}+(?:[.,:/-]\p{N}+)*(?:[\p{L}\p{M}][\p{L}\p{M}\p{N}]*)?|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|.`;
const pattern=new RegExp([web,versions,syntax,file,ordinary].join('|'),'gsu');
export const other=s=>s.match(pattern)||[];
