const ordinary=String.raw`\s+|[\p{L}\p{M}][\p{L}\p{M}\p{N}]*(?:[-_'’][\p{L}\p{M}\p{N}]+)*|\p{N}+(?:[.,:/-]\p{N}+)*(?:[\p{L}\p{M}][\p{L}\p{M}\p{N}]*)?|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|.`;
const web=String.raw`(?:https?:\/\/|www\.)[A-Za-z0-9](?:[A-Za-z0-9\-._~:/?#\[\]@!$&'()*+,;=%]*[A-Za-z0-9_~/#%=-])?|[A-Za-z0-9.!#$%&'*+\-/=?^_\x60{|}~]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}|[@#][A-Za-z0-9_]+`;
const pattern=new RegExp([web,ordinary].join('|'),'gsu');
export const other=s=>s.match(pattern)||[];
