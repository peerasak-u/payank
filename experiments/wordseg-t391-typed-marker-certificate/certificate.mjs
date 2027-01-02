// Deliberately tiny finite syntax certificate, not a lexical-code dictionary.
const CODE=['ป้ายรหัส','หมายเลข','ตัวระบุ','รหัส'],SYMBOL=['ตัวอักษร','สัญลักษณ์','อักษร'],NEUTRAL=['เครื่องหมาย','ตัวเลือก','หัวข้อ','ป้าย'];
const NAMES=['อักษรย่อ','ชื่อย่อ','ตัวย่อ','คำย่อ','ย่อว่า','ย่อจาก'];
const C=['รายการ','แผ่น','ตัว','ข้อ','ชุด','ช่อง','จุด','อัน','ใบ'];
const Q=[null,null,['สอง','2','๒'],['สาม','3','๓'],['สี่','4','๔']];
const SPACE='\u005cs*',alt=a=>'(?:'+a.join('|')+')',opt=a=>'(?:'+a+')?',seq=(...a)=>a.join(SPACE);
const CL=alt(C),LINK=alt(['ได้แก่','ดังนี้','คือ','เป็น','ว่า',':']);
const DIRECTIVE=alt(['กรุณา','โปรด','ต้อง','ให้']),ACTION=alt(['บันทึก','กรอก','ระบุ','เลือก','ตรวจ','อ่าน','จด','นับ','เก็บ','ส่ง','ติด']);
const DIST=alt(['อย่ารวม','ห้ามรวม','ไม่ให้รวม',seq(opt(DIRECTIVE),opt(ACTION),alt(['แยก',seq('ทีละ',CL),seq('คนละ',CL),seq('แต่ละ',CL)]))]);
const DOTDIST=seq(opt(DIRECTIVE),alt([seq('จุด',alt(['ไม่รวม','แยก','ลบ','ตัด'])),seq(alt(['แยก','ลบ','ตัด']),'จุด')]));
const makeOwners=(nouns,k)=>{const N=alt(nouns),num=alt(Q[k]);return [seq(N,opt(alt(['จำนวน','ทั้ง'])),num,opt(CL)),seq(num,N,opt(CL))]};
const preSpace='^'+SPACE,postSpace=SPACE+'$';
function matchStart(text,pattern){return text.match(new RegExp(preSpace+pattern,'u'))}
function matchEnd(text,pattern){return text.match(new RegExp(pattern+postSpace,'u'))}
function aligned(m,offset,edges){return m&&edges.has(offset+m.index)&&edges.has(offset+m.index+m[0].length)}
function startMatch(text,pattern,offset,edges){const m=matchStart(text,pattern);return aligned(m,offset,edges)}
function endMatch(text,pattern,offset,edges){const m=matchEnd(text,pattern);return aligned(m,offset,edges)}
export function typedCertificate(text,a,b,k,edges){
 if(k<2||k>4||!edges.has(a)||!edges.has(b))return {kind:'native',reason:'scope'};
 // Only inspect context, never candidate literal content.
 const left=text.slice(0,a),right=text.slice(b);
 const affirm=alt(NAMES);
 if(endMatch(left,seq(affirm,opt(LINK)),0,edges)||startMatch(right,seq(opt(LINK),affirm),b,edges))return{kind:'native',reason:'whole-definition'};
 const hits=[];
 for(const [kind,nouns] of [['code',CODE],['symbol',SYMBOL],['neutral',NEUTRAL]]){
  for(const owner of makeOwners(nouns,k)){
   const lm=endMatch(left,seq(owner,opt(LINK)),0,edges);
   const dist=kind==='symbol'?DOTDIST:DIST;
   // Pattern 1: OWNER [LINK] TARGET DISTR.
   if(lm&&startMatch(right,dist,b,edges))hits.push(kind);
   // Pattern 2: TARGET LINK OWNER DISTR.
   if(startMatch(right,seq(LINK,owner,dist),b,edges))hits.push(kind);
   // Pattern 3: OWNER [LINK] TARGET immediately followed by a linked typed reference.
   // Repeated same typed owner is exact; demonstrative classifier is tied to the owner's
   // classifier using a separate direct match, not arbitrary intervening nouns.
   if(lm&&startMatch(right,seq(opt(alt(['[.]',';'])),owner,dist),b,edges))hits.push(kind);
   for(const cls of C){
    const withClass=owner.endsWith(opt(CL))?owner.slice(0,-opt(CL).length)+cls:owner;
    if(endMatch(left,seq(withClass,opt(LINK)),0,edges)&&startMatch(right,seq(opt(alt(['[.]',';'])),cls,alt(['เหล่านี้','นี้']),dist),b,edges))hits.push(kind);
   }
  }
 }
 const uniq=new Set(hits);
 if(uniq.size!==1)return{kind:'native',reason:uniq.size?'conflict':'no-certificate'};
 const kind=[...uniq][0];
 if(kind==='neutral')return{kind:'native',reason:'dot-attachment-unknown'};
 return{kind,reason:'typed-certificate'};
}
