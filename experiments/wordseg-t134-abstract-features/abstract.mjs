const C=new Uint8Array(0x60);for(const [i,g] of ['กขฃคฅฆ','ง','จฉชซฌฎฏฐฑฒดตถทธศษส','ญณนรลฬ','บปผฝพฟภ','ม','วย','หฮอฤฦ','เแโใไ','ะาๅำ','ัิีึืุู','่้๊๋','์','็ฺํ๎'].entries())for(const c of g)C[c.charCodeAt(0)-0xe00]=i+1;
const cl=(s,j)=>C[s.charCodeAt(j)-0xe00]||0;
export function abstract(s,t,p,sy,i){
 const a=cl(s,t-2),b=cl(s,t-1),c=cl(s,t),d=cl(s,t+1);
 const scan=(j,step)=>{let consonant=0,flags=0;for(let q=0;q<3;q++,j+=step){const k=cl(s,j);if(k&&k<=8){if(!consonant)consonant=k}else if(k>=9)flags|=k===9?1:k===13?2:k>=11?4:0}return consonant+16*flags};
 const len=j=>Math.min(7,sy[j]?.text.length||0);
 return [b+16*c+256*+(p===0),a+16*b+256*c+4096*d,len(i-1)+8*len(i)+64*len(i+1)+512*Math.min(7,p)+4096*b+65536*c,scan(t-1,-1)+128*scan(t,1)]
}
