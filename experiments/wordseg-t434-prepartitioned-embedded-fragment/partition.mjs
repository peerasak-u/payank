export const alphabet='กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรฤลฦวศษสหฬอฮ';
export function initialPartition(token){
 const a=[...token];if(!a.length||!a.every(c=>/[ก-ฮะ-ฺเ-๎]/u.test(c)))return null;
 const z=/^[เแโใไ]$/u.test(a[0])?a[1]:a[0],i=alphabet.indexOf(z??'');
 if(!z||i<0)return null;return i%2?'B':'A';
}
export const classes={A:[...alphabet].filter((_,i)=>i%2===0).join(''),B:[...alphabet].filter((_,i)=>i%2===1).join('')};
