import fs from 'node:fs';import {createHash} from 'node:crypto';import {unpackWeights} from './unpack.mjs';import {createModel} from './build-source-private/runtime.mjs';import {pathToFileURL} from 'node:url';
const expected=JSON.parse(fs.readFileSync('expected-parity.json')),a=JSON.parse(fs.readFileSync('aggregate.json')),fixtures=['ท้องฟ้าสีม่วงก่อนพระอาทิตย์ตก','แมวกำลังนอนข้างหน้าต่าง','เปิดแอปแล้วลองเชื่อมต่อ Wi-Fi','ส่งเอกสารถึงคุณสมชายเวลา 09.45 น.','อุณหภูมิ 23.4°C ณ กรุงเทพฯ','วิทยาศาสตร์ช่วยให้เราเข้าใจธรรมชาติ','abc😀ภาษาไทย\nอีกบรรทัดหนึ่ง','ระบบรายงานยอดขายประจำวัน','เด็กๆกำลังวิ่งเล่นอยู่ในสวน','โปรดตรวจสอบที่อยู่ก่อนยืนยันคำสั่งซื้อ'];
let count=0, comparisons=0;
for(const [name,sha] of Object.entries(expected)){
 const d='packages/'+name+'/',bytes=fs.readFileSync(d+'weights.rans'),w=unpackWeights(bytes);
 if(createHash('sha256').update(w).digest('hex')!==sha)throw Error('weight parity '+name);
 const cfg=JSON.parse(fs.readFileSync(d+'result.json')),m=createModel(cfg,w),rt=await import(pathToFileURL(process.cwd()+'/'+d+'runtime.mjs'));const m2=rt.createModel(cfg,w);
 for(const t of fixtures){
 const direct=m.tokenize(t), packed=rt.tokenize(t);
 if(JSON.stringify(direct)!==JSON.stringify(packed)||packed.join('')!==t)throw Error('tokens '+name);
 const z=m.boundary(t),z2=m2.boundary(t);if(z.length!==z2.length||z.some((v,i)=>!Object.is(v,z2[i])))throw Error('boundary '+name);comparisons++;}
 count++;
}
fs.writeFileSync('parity-aggregate.json',JSON.stringify({packages:count,exactDecodedWeightHashes:count,fixtures:fixtures.length,exactTokenAndBoundaryComparisons:comparisons,sourceReconstruction:true},null,2)+'\n');console.log(count,comparisons)
