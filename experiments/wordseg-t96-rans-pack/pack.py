"""Static four-symbol byte-renormalized rANS (12-bit precision) for exact original weights.
Header original levels(4), coefficient count(u32), four frequencies(u16), original sentinel(1), initial decoder state(u32), reversed renorm bytes.
"""
import pathlib,collections,struct,shutil,json,hashlib,math
P=pathlib.Path.cwd();W=P.parent
models={'T91-46K':'payank-t91-nonwiki-distill/final/clean-b16-mix-ep4','T74-95K':'payank-t74-clean-coverage-distill/final/clean-b18-mix-ep0','T87-291K':'payank-t87-context-distill/final/clean-b20-mix-ep0','T57-291K':'payank-t57-numeric-structure/packages/file-combo'}
M=4096;L=1<<23
def size(p):return sum(x.stat().st_size for x in p.rglob('*')if x.is_file())
summary={}
for k,v in models.items():
 src=W/v;d=P/'packages'/k;shutil.copytree(src,d,dirs_exist_ok=True)
 b=(src/'weights.bin').read_bytes();symbols=[(v>>s)&3 for v in b[4:-1]for s in (0,2,4,6)];counts=collections.Counter(symbols);targets=[counts[i]*M/len(symbols)for i in range(4)];freq=[max(1,math.floor(t))for t in targets]
 while sum(freq)<M:freq[max(range(4),key=lambda i:targets[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(4)if freq[i]>1),key=lambda i:freq[i]-targets[i])]-=1
 cum=[sum(freq[:i])for i in range(4)];state=L;out=bytearray()
 for s in reversed(symbols):
  f=freq[s];limit=((L>>12)<<8)*f
  while state>=limit:out.append(state&255);state>>=8
  state=(state//f)*M+(state%f)+cum[s]
 z=b[:4]+struct.pack('<I4H',len(symbols),*freq)+b[-1:]+struct.pack('<I',state)+bytes(reversed(out))
 (d/'weights.rans').write_bytes(z);(d/'weights.bin').unlink();shutil.copyfile(P/'unpack.mjs',d/'unpack.mjs')
 p=d/'runtime.mjs';s=p.read_text();assert "read('weights.bin')"in s;s="import{unpackWeights}from'./unpack.mjs';\n"+s.replace("read('weights.bin')","unpackWeights(read('weights.rans'))");p.write_text(s)
 summary[k]={'rawWeightBytes':len(b),'packedWeightBytes':len(z),'rawPackageBytes':size(src),'packedPackageBytes':size(d),'weightSha256':hashlib.sha256(b).hexdigest(),'source':str(src.relative_to(W)),'symbols':len(symbols),'frequency':freq}
(P/'pack-aggregate.json').write_text(json.dumps({'scope':'Exact lossless static four-symbol rANS, disk package only, decode once; after load the original 2-bit array and runtime are unchanged. No lexical dictionary or training.','models':summary},indent=2)+'\n')
