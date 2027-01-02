import fs from'node:fs';import{render,displayA,displayB}from'./render.mjs';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function run(pre,target){const text=pre.join(''),a=text.indexOf(target);return render(text,a,a+target.length,pre)}
const x=run(['ก่อน',' ','คำ','ยาวมากเกินสิบสองหน่วยภาษาไทย','  ','ก.ข.',' ','หลัง','สั้น',' ','ข.ฃ.',' ','!','อีก'], 'ก.ข.');
const y=run(['ก่อน',' ','คำ','ยาวมากเกินสิบสองหน่วยภาษาไทย','  ','ค.ฅ.',' ','หลัง','สั้น',' ','ฃ.ค.',' ','!','อีก'], 'ค.ฅ.');
if(!x.supported||!y.supported||!eq(x.A,y.A)||x.actual1024Bits!==y.actual1024Bits||!eq(x.B,y.B))throw Error('same-shape mask parity');
if(displayA(x.A).includes('ก.ข.')||displayA(x.A).includes('ข.ฃ.')||displayB(x.B).includes('ก.ข.')||displayB(x.B).includes('ข.ฃ.'))throw Error('literal identity leaked');
const z=run(['ก่อน',';','คำ',' ','ก.ข.',' ','หลัง','?','นอก'], 'ก.ข.');
const s=displayB(z.B);if(s.includes('ก่อน')||s.includes('นอก')||!s.includes('คำ')||!s.includes('หลัง'))throw Error('clause delimiter');
const clip=run(['ก'.repeat(180),' ','ก.ข.',' ','ข'.repeat(190)],'ก.ข.');const b=clip.B.units.filter(u=>u.literal).map(u=>u.literal).join('');if(b.length>320||!clip.B.leftClipped||!clip.B.rightClipped)throw Error('clause cap');
const u=run(['ก่อน ก.ข. หลัง'],'ก.ข.');if(u.supported)throw Error('unaligned');
const other=run(['ก่อน',' ','ก.ข.',' ','ค.ฅ.',' ','หลัง'],'ก.ข.');if(!other.A.sides.R.units.some(v=>v.otherShape))throw Error('other mask');
fs.writeFileSync('fixture-aggregate.json',JSON.stringify({fixtureChecks:6,actualImportedFeatureVectorParity:true,identityMaskParity:true,clauseCapAndBoundary:true,unsupportedAbstains:true,scope:'invented assertions only, no corpus or model use'},null,2)+'\n');console.log('fixtures only passed');
