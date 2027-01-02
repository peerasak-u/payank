// T371: shape and bounded outside-candidate context only.
export const width=1024;
function fnv(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function category(c){
 if(!c)return 'edge';if(/\s/u.test(c))return 'space';if(/[ก-ฮ]/u.test(c))return 'consonant';
 if(/[เแโใไ]/u.test(c))return 'preV';if(/[ะ-ฺ็-๎]/u.test(c))return 'thaiMark';
 if(/\p{N}/u.test(c))return 'number';if(/[A-Za-z]/u.test(c))return 'latin';
 if(/[.ฯ]/u.test(c))return 'mark';if(/\p{P}/u.test(c))return 'punct';return 'other';
}
export function features(text,a,b){
 const s=text.slice(a,b),parts=s.split('.').slice(0,-1);
 if(!/^(?:[ก-ฮ]{1,2}\.){2,4}$/u.test(s))throw Error('candidate shape');
 const tags=[],add=(...z)=>tags.push(z.join(':'));
 add('N',parts.length);add('W',parts.map(p=>p.length).join(''));
 const singles=parts.every(x=>x.length===1);add('single',+singles);
 let progress='n/a',repeat=0;
 if(singles){const cp=parts.map(x=>x.charCodeAt(0)),d=cp.slice(1).map((x,i)=>x-cp[i]);repeat=+(new Set(cp).size!==cp.length);
  progress=d.every(x=>x===1)?'adjAsc':d.every(x=>x===-1)?'adjDesc':d.every(x=>x>0)?'asc':d.every(x=>x<0)?'desc':'other';}
 add('order',progress);add('repeat',repeat);
 for(const [side,c] of [['L',text.slice(Math.max(0,a-12),a).split('').reverse().join('')],['R',text.slice(b,b+12)]]){
  const gap=Math.min(4,(c.match(/^\s*/u)||[''])[0].length);add(side,'gap',gap);add(side,'len',Math.min(c.length,12));
  for(let i=0;i<4;i++)add(side,'category',i,category(c[i]));
  add(side,'edge',+(side==='L'?a<=12:text.length-b<=12));
  for(let i=0;i<c.length;i++)for(let n=1;n<=3&&i+n<=c.length;n++)add(side,Math.floor(i/4),n,c.slice(i,i+n));
 }
 return Uint16Array.from([...new Set(tags.map(t=>fnv(t)&(width-1)))].sort((a,b)=>a-b));
}
export function score(cfg,weights,idx){if(weights.length!==width)throw Error('gate size');let sum=0;for(const j of idx)sum+=weights[j];return sum*cfg.scale+cfg.bias}
export const threshold=Math.log(9);
export function permit(cfg,weights,text,a,b){return score(cfg,weights,features(text,a,b))>=threshold}
