"""Lossless fixed prefix code for four packed 2-bit coefficient symbols.
Output header: original 4 signed levels, little u32 coefficient count, 4 symbols in frequency order, original trailing sentinel, MSB prefix stream.
"""
import pathlib,collections,struct,shutil,json,hashlib
P=pathlib.Path.cwd();W=P.parent
models={'T91-46K':'payank-t91-nonwiki-distill/final/clean-b16-mix-ep4','T74-95K':'payank-t74-clean-coverage-distill/final/clean-b18-mix-ep0','T87-291K':'payank-t87-context-distill/final/clean-b20-mix-ep0','T57-291K':'payank-t57-numeric-structure/packages/file-combo'}
def size(p):return sum(x.stat().st_size for x in p.rglob('*')if x.is_file())
summary={}
decoder=P/'unpack-fast.mjs'
for k,v in models.items():
 src=W/v;d=P/'packages'/k;shutil.copytree(src,d,dirs_exist_ok=True);b=(src/'weights.bin').read_bytes();symbols=[(v>>s)&3 for v in b[4:-1]for s in (0,2,4,6)];freq=collections.Counter(symbols);order=sorted(range(4),key=lambda x:(-freq[x],x));codes=dict(zip(order,[(0,1),(2,2),(6,3),(7,3)]))
 accum=0;bits=0;out=bytearray()
 for s in symbols:
  v,n=codes[s];accum=(accum<<n)|v;bits+=n
  if bits>=8:
   bits-=8;out.append((accum>>bits)&255);accum&=(1<<bits)-1
 if bits:out.append(accum<<(8-bits))
 z=b[:4]+struct.pack('<I',len(symbols))+bytes(order)+b[-1:]+bytes(out)
 (d/'weights.huf').write_bytes(z);(d/'weights.bin').unlink();shutil.copyfile(decoder,d/'unpack.mjs')
 p=d/'runtime.mjs';s=p.read_text();assert "read('weights.bin')"in s;s="import{unpackWeights}from'./unpack.mjs';\n"+s.replace("read('weights.bin')","unpackWeights(read('weights.huf'))");p.write_text(s)
 summary[k]={'rawWeightBytes':len(b),'packedWeightBytes':len(z),'rawPackageBytes':size(src),'packedPackageBytes':size(d),'weightSha256':hashlib.sha256(b).hexdigest(),'source':str(src.relative_to(W)),'symbols':len(symbols)}
(P/'pack-aggregate.json').write_text(json.dumps({'scope':'Lossless disk/package compression only; original 2-bit weights expanded once on model initialization; runtime arithmetic unchanged, no new model or accuracy tuning.','models':summary},indent=2)+'\n')
