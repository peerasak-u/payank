import fs from 'node:fs';import crypto from 'node:crypto';
import {runs} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/base/syllable-features.mjs';
import {features} from '../../payank-recover/experiments/wordseg-t26-family-masking/arms/base41/features.mjs';
const read=p=>fs.readFileSync(p,'utf8').trimEnd().split('\n').map(JSON.parse),R='../rebuild/',rows=read(R+'v13-private.jsonl'),manifest=read('verified-scope-private.jsonl'),roots=JSON.parse(fs.readFileSync(R+'group-roots-private.json')),fold=JSON.parse(fs.readFileSync(R+'row-folds-private.json'));
const h=x=>crypto.createHash('sha256').update(x).digest(),certRoot=root=>h('T407-cert-40701:'+String(root)).readUInt32BE(0)%5===0;
const seg=new Intl.Segmenter('th',{granularity:'grapheme'}),thai=/^[ก-ฮะ-ฺเ-๎]+$/u;
const manifestRows=new Set(manifest.map(x=>x.rowIndexV13));if(manifestRows.size!==10405)throw Error('scope');
const foldData=[0,1,2].map(k=>({train:[],cert:[],optional:0,known:0,matrix:[]}));
for(const m of manifest){
 const i=m.rowIndexV13,r=rows[i],f=fold[i];if(m.root!==roots[i]||m.fold!==f||r.partition!=='train')throw Error('scope');
 const dst=foldData[f],cert=certRoot(roots[i]);
 (cert?dst.cert:dst.train).push(i);if(cert)continue;
 const S=new Set(),L=new Set(),sm=new Set([...(r.maskPositions||[]),...(r.shortMaskPositions||[])]),lm=new Set(r.longMaskPositions||[]);
 let p=0;for(const t of r.tokens){p+=t.length;S.add(p)}p=0;for(const t of r.longTokens){p+=t.length;L.add(p)}
 const safe=new Set([...seg.segment(r.text)].map(x=>x.index));
 for(const run of runs(r.text))if(run.thai)for(const {t,f:feat}of features(run.text)){
  const at=t+run.start;if(!safe.has(at)||/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(r.text[at])||/[เแโใไ]/.test(r.text[at-1]))continue;
  const sk=!sm.has(at),lk=!lm.has(at);if(!sk&&!lk)continue;
  const a=+S.has(at),b=+L.has(at);if(sk&&lk&&b>a)throw Error('nested');dst.known++;dst.optional+=+(sk&&lk&&a&&!b);
  if(feat.length<41)throw Error('features');dst.matrix.push(a,b,+sk,+lk,...feat.slice(0,41));
 }
}
const support=[];
for(let k=0;k<3;k++){
 const rest=[0,1,2].filter(j=>j!==k),fit=rest.flatMap(j=>foldData[j].train),cert=rest.flatMap(j=>foldData[j].cert),strict=cert.filter(i=>![...(rows[i].maskPositions||[]),...(rows[i].shortMaskPositions||[]),...(rows[i].longMaskPositions||[])].length);
 const a=new Set(fit.map(i=>roots[i])),b=new Set(cert.map(i=>roots[i]));if([...a].some(x=>b.has(x)))throw Error('root overlap');
 const raw=fit.map(i=>rows[i].text.normalize('NFC')).join('\0'),cache=new Map();
 let oov=0;for(const i of strict)for(const t of rows[i].tokens)if(t.length>=7&&thai.test(t)){let n=t.normalize('NFC');if(!cache.has(n))cache.set(n,!raw.includes(n));oov+=+cache.get(n)}
 support.push({outerExcluded:k,fitRows:fit.length,certificateRows:cert.length,strictCertificateRows:strict.length,strictRoots:new Set(strict.map(i=>roots[i])).size,longOOV:oov,optionalFit:rest.reduce((n,j)=>n+foldData[j].optional,0),sourceFitOptional:rest.map(j=>foldData[j].optional),pass:strict.length>=200&&oov>=100&&rest.reduce((n,j)=>n+foldData[j].optional,0)>=500});
}
const pass=support.every(x=>x.pass)&&support.reduce((n,x)=>n+x.strictCertificateRows,0)>=1000;
const out={support,pass,rootHash:'T407-cert-40701:',folds:foldData.map(x=>({trainRows:x.train.length,certRows:x.cert.length,known:x.known,optional:x.optional})),independentNoScore:true};
fs.writeFileSync('certificate-support-aggregate.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
if(!pass)process.exit(0);
for(let j=0;j<3;j++){
 const d=foldData[j];const a=new Uint32Array(d.matrix);if(a.length!==d.known*45)throw Error('matrix shape');fs.writeFileSync('source'+j+'-fit-private.u32',Buffer.from(a.buffer));
}
fs.writeFileSync('cert-split-private.jsonl',JSON.stringify(foldData.map(({matrix,...x})=>x))+'\n');
