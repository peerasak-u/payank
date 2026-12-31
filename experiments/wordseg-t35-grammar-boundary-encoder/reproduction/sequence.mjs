import {segment}from'../arena-t25-nodict-contrast/package/base/payank/dist/index.js';
const G=['กขคฆง','จฉชฌญ','ฏฐฑฒณ','ตถทธนด','ปผพภมบ'];
const GP=['VEL','PAL','RET','DEN','LAB'];
const ROW=['STOP1','ASP1','STOP2','ASP2','NAS'];
const consonant=c=>/^[ก-ฮ]$/u.test(c)&&!/[ฤฦ]/u.test(c);
function place(c){
 for(let i=0;i<G.length;i++)if(G[i].includes(c))return GP[i];
 if(/[ศษสซ]/u.test(c))return'SIB';
 if(/[ฝฟ]/u.test(c))return'FRIC_LAB';
 if(/[รลฬ]/u.test(c))return'LIQ';
 if(/[ยว]/u.test(c))return'GLIDE';
 if(/[หฮอ]/u.test(c))return'GLOT';
 return'OTHER';
}
function row(c){
 for(let i=0;i<5;i++){const p=G[i].indexOf(c);if(p!==-1)return ROW[Math.min(p,4)]==='NAS'&&p>=5?'STOP1':ROW[Math.min(p,4)]}
 if(/[ศษสซฝฟหฮ]/u.test(c))return'FRIC';
 if(/[รลฬยว]/u.test(c))return'SONOR';
 if(c==='อ')return'GLOT';
 return'OTHER';
}
function glyph(c){
 if(/[เแ]/u.test(c))return'V_LEAD_FRONT';if(c==='โ')return'V_LEAD_BACK';if(/[ใไ]/u.test(c))return'V_LEAD_AI';
 if(/[ะั]/u.test(c))return'V_A_SHORT';if(/[าๅ]/u.test(c))return'V_A_LONG';if(c==='ำ')return'V_AM';
 if(/[ิี]/u.test(c))return c==='ิ'?'V_HIGH_FRONT_SHORT':'V_HIGH_FRONT_LONG';
 if(/[ึื]/u.test(c))return c==='ึ'?'V_HIGH_MID_SHORT':'V_HIGH_MID_LONG';
 if(/[ุู]/u.test(c))return c==='ุ'?'V_HIGH_BACK_SHORT':'V_HIGH_BACK_LONG';
 if(/[ฤฦ]/u.test(c))return'V_INDEP_INDIC';
 if(/[่้]/u.test(c))return'TONE_COMMON';if(/[๊๋]/u.test(c))return'TONE_HIGH';
 if(c==='์')return'SILENT';if(c==='็')return'SHORT_MARK';if(/[ํฺ๎]/u.test(c))return'INDIC_MARK';return'UNK';
}
function vowel(v){
 if(!v)return'UNK';
 if(v.includes('สระแฝง'))return v.includes('เปิด')?'IMPLICIT_OPEN':'IMPLICIT_CLOSED';
 // Frame names from parser are abstract phonological categories, never original surface slices.
 if(/^(อะ|อะ-ปิด)$/.test(v))return'A_SHORT';if(v==='อา')return'A_LONG';if(v==='อำ')return'AM';
 if(/^(อิ|อี)$/.test(v))return v==='อิ'?'I_SHORT':'I_LONG';
 if(/^(อึ|อือ?)$/.test(v))return v==='อึ'?'UE_SHORT':'UE_LONG';
 if(/^(อุ|อู)$/.test(v))return v==='อุ'?'U_SHORT':'U_LONG';
 if(/เอีย|เอือ|อัว/.test(v))return'DIPH';
 if(/ไอ|ใอ/.test(v))return'AI';if(/เอา/.test(v))return'AU';
 if(/เออ/.test(v))return'CENTRAL';if(/แอ|เอ/.test(v))return'FRONT';if(/โอ|ออ|เอาะ/.test(v))return'BACK';
 if(/[ฤฦ]/u.test(v))return'INDIC_V';return'OTHER_V';
}
const cans='กดบนงมยว';
function coda(co){
 if(!co)return'OPEN';
 if(co.length>1)return'CLUSTER';
 const c=co[0],can=cans.includes(c)?'CAN':'ALT';
 let k='OTHER';
 if(/[กขคฆ]/u.test(c))k='VEL_STOP';
 else if(/[ดจชซฎฏฐฑฒตถทธศษส]/u.test(c))k='COR_STOP';
 else if(/[บปพฟภ]/u.test(c))k='LAB_STOP';
 else if(/[นญณรลฬ]/u.test(c))k='COR_NAS';
 else if(c==='ง')k='VEL_NAS';else if(c==='ม')k='LAB_NAS';else if(/[ยว]/u.test(c))k='GLIDE';
 // Merge canonical/alternative as a categorical feature; no spelling-specific ID.
 return k+'_'+can;
}
export const streamNames=['written_place','written_manner','syllable_role','junction'];
export function sequences(word){
 const p=[],r=[],role=[],joint=[];
 for(const c of word){
  if(consonant(c)){p.push('C_'+place(c));r.push('C_'+row(c))}
  else{const v=glyph(c);p.push(v);r.push(v)}
 }
 for(const s of segment(word,{lexicon:false,context:false})){
  const a=s.analysis;
  if(!a){role.push('O_UNK','V_UNK','D_UNK','END_SYL');joint.push('O_UNK','V_UNK','D_UNK');continue}
  const oc=[...(a.onset||'')].filter(consonant);const o=oc.length?'O_'+place(oc[0]):'O_UNK',v='V_'+vowel(a.vowel),d='D_'+coda(a.coda);
  role.push(o);if(oc.length>1)role.push('CLUSTER_'+(oc.length>2?'3PLUS':'2'),'FOLLOW_'+place(oc[1]));
  role.push(v,d);if(a.tone)role.push(/[่้]/u.test(a.tone)?'TONE_COMMON':'TONE_HIGH');if(a.silent)role.push(a.silent.includes('์')?'SILENT_MARKED':'SILENT_WRITTEN');
  role.push('END_SYL');joint.push(o,v,d);
 }
 // No explicit syllable boundary in joint stream: D category followed directly by next O category.
 return[p,r,role,joint]
}
