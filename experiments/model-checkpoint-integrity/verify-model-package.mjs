import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function fail(message) { throw new Error(message); }
function inventory(root) {
  const files=[];
  function visit(dir, prefix='') {
    for (const ent of fs.readdirSync(dir,{withFileTypes:true})) {
      const name=prefix+ent.name;
      if(ent.isSymbolicLink()) fail('symlink: '+name);
      const full=path.join(dir,ent.name);
      if(ent.isDirectory()) visit(full,name+'/');
      else if(ent.isFile()) { const data=fs.readFileSync(full); files.push({path:name,bytes:data.length,sha256:sha(data)}); }
      else fail('non-regular entry: '+name);
    }
  }
  visit(root);
  files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  if(!files.length) fail('empty package');
  return {schema:'payank-model-package-v1',bytes:files.reduce((n,f)=>n+f.bytes,0),files};
}
function canonical(obj) { return Buffer.from(JSON.stringify(obj,null,2)+'\n'); }
function verify(root,manifestFile) {
  const expected=fs.readFileSync(manifestFile);
  const actual=canonical(inventory(root));
  if(!actual.equals(expected)) fail('package differs from frozen manifest');
  return {manifest:JSON.parse(expected),digest:sha(expected)};
}
const sets=['tud','pud','ws160','vistec','bestdd','orchidndd','khm'];
function verifyScore(manifestDigest,receiptFile) {
  const r=JSON.parse(fs.readFileSync(receiptFile,'utf8'));
  if(r.modelManifestSha256!==manifestDigest) fail('score is not bound to this precise package');
  if(r.benchmarkRevision!=='08fb0d91d870da6ed3acb7bf2a5f676e88697ea0') fail('unexpected benchmark revision');
  if(r.scope!=='official-seven-set-eval-only') fail('not official evaluation receipt');
  if(Object.keys(r.sets??{}).sort().join(',')!==[...sets].sort().join(',')) fail('wrong set inventory');
  let rows=0,word=0,boundary=0;
  for(const n of sets){ const s=r.sets[n];if(!Number.isInteger(s.rows)||s.rows<=0) fail('invalid row count: '+n);rows+=s.rows;for(const k of ['wordF1','boundaryF1'])if(!Number.isFinite(s[k])||s[k]<0||s[k]>100)fail('invalid percent: '+k);word+=s.wordF1;boundary+=s.boundaryF1; }
  if(rows!==40073) fail('wrong official row count');
  if(Math.abs(r.wordF1-word/7)>1e-7||Math.abs(r.boundaryF1-boundary/7)>1e-7)fail('macro score mismatch');
  return {rows,wordF1:word/7,boundaryF1:boundary/7};
}
const [cmd,root,manifest,receipt]=process.argv.slice(2);
if(!root||!manifest)fail('usage: create|verify|verify-score PACKAGE_DIR MANIFEST_JSON [RECEIPT_JSON]');
if(cmd==='create') {
  const rootAbs=path.resolve(root),dest=path.resolve(manifest);
  if(dest===rootAbs||dest.startsWith(rootAbs+path.sep))fail('manifest must be outside package');
  const b=canonical(inventory(root)); fs.writeFileSync(dest,b,{flag:'wx'}); console.log(JSON.stringify({manifestSha256:sha(b),bytes:JSON.parse(b).bytes}));
} else if(cmd==='verify'||cmd==='verify-score') {
  const {manifest:m,digest}=verify(root,manifest);const output={manifestSha256:digest,bytes:m.bytes,files:m.files.length};
  if(cmd==='verify-score'){if(!receipt)fail('missing evaluation receipt');Object.assign(output,verifyScore(digest,receipt));}
  console.log(JSON.stringify(output));
} else fail('unknown command');
