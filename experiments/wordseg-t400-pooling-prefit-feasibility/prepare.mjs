import fs from'node:fs';import crypto from'node:crypto';
const B='../T342-seed-soup/packages/rounded-new-f0',P='../rebuild/v13-private.jsonl';
const rows=fs.readFileSync(P,'utf8').trim().split('\n');const ix=Array.from({length:rows.length},(_,i)=>[i,crypto.createHash('sha256').update('T280-speed:'+i).digest('hex')]).sort((a,b)=>a[1].localeCompare(b[1])).slice(0,100).map(x=>x[0]);
const ordinary=ix.map(i=>JSON.parse(rows[i]).text);
// 100 fixed invented stress strings, structural shape/context only; no training/labels.
// Distinct target shapes via deterministic arithmetic; long and multiple-shape contexts.
const consonants='กขคงจฉชซตถทนบปผฝพฟมยรลวศสห';
const forms=Array.from({length:100},(_,i)=>{
 const n=2+i%3,letters=Array.from({length:n},(_,j)=>consonants[(i+7*j)%consonants.length]+'.').join('');
 const alt=Array.from({length:2+i%2},(_,j)=>consonants[(i+3+5*j)%consonants.length]+'.').join('');
 const variants=[
  'ช่วงนี้เราจัดของบนชั้นแล้วบันทึกข้อความในสมุด '+letters+' ก่อนกลับไปส่งเอกสารอีกครั้ง',
  'กรุณาเลือกบัตรที่วางอยู่ด้านซ้ายและจัดกระเป๋าให้ครบ '+letters+' จากนั้นเดินไปถามคนที่รออยู่หน้าประตู',
  'ตัวแทนหน่วยงาน '+letters+' มารับหนังสือและส่งสำเนาอีกชุดให้ร้าน '+alt+' ภายในวันเดียวกัน',
  'ห้องทดลองจัดแผงไว้ด้านใน ช่วยตรวจรายการ '+letters+' ตามที่บันทึกไว้แล้วนำใบใหม่ไปติดหน้าโต๊ะ',
  'หลังจากที่ทุกคนเก็บอุปกรณ์แล้วเจ้าหน้าที่เดินไปอีกอาคารเพื่อเตรียมงานในวันพรุ่งนี้และเขียนกำกับว่า '+letters+' ตรงขอบกระดาษ'
 ];
 return variants[i%5]
});
fs.writeFileSync('timing-raw-private.json',JSON.stringify({ordinary,stress:forms}));
let x=40001;const b=Buffer.alloc(3096);
for(let h=0;h<3;h++){const off=h*1032;for(let j=0;j<1024;j++){x^=x<<13;x^=x>>>17;x^=x<<5;const q=((x>>>0)%7+1)*((x&8)?1:-1);b.writeInt8(q,off+j)}b.writeFloatLE(.002,off+1024);b.writeFloatLE(3.25,off+1028)}
fs.writeFileSync('synthetic-heads-private.bin',b);
console.log({ordinary:ordinary.length,ordinaryChars:ordinary.reduce((s,x)=>s+x.length,0),stress:forms.length,stressChars:forms.reduce((s,x)=>s+x.length,0),headBytes:b.length,binaryNonzero:true});
