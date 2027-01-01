import pathlib,collections,struct,shutil,json,hashlib,math
P=pathlib.Path(__file__).resolve().parent;W=P.parent
base=W/'payank-t135-corrected-qat-distill/trimmed/distill-ep2'
M=4096;L=1<<23
def size(d):return sum(f.stat().st_size for f in d.rglob('*') if f.is_file())
def encode(b):
 symbols=[(v>>s)&3 for v in b[4:-1]for s in (0,2,4,6)];counts=collections.Counter(symbols);targets=[counts[i]*M/len(symbols)for i in range(4)];freq=[max(1,math.floor(t))for t in targets]
 while sum(freq)<M:freq[max(range(4),key=lambda i:targets[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(4)if freq[i]>1),key=lambda i:freq[i]-targets[i])]-=1
 cum=[sum(freq[:i])for i in range(4)];state=L;out=bytearray()
 for s in reversed(symbols):
  f=freq[s];limit=((L>>12)<<8)*f
  while state>=limit:out.append(state&255);state>>=8
  state=(state//f)*M+(state%f)+cum[s]
 z=b[:4]+struct.pack('<I4H',len(symbols),*freq)+b[-1:]+struct.pack('<I',state)+bytes(reversed(out))
 return z
summary={}
for id in ['bce-6101','bce-2718','crf-6101','crf-2718']:
 d=P/'packages'/id;shutil.copytree(base,d,dirs_exist_ok=True)
 # same deployed head in both controls: BCE head is all zero.
 shutil.copyfile(W/'payank-t149-context-crf/crf.mjs',d/'crf.mjs')
 shutil.copyfile(W/'payank-t149-context-crf/runtime-proposed.mjs',d/'runtime.mjs')
 shutil.copyfile(P/(id+'.crf'),d/'crf.bin')
 b=(P/(id+'.bin')).read_bytes();z=encode(b);(d/'weights.rans').write_bytes(z)
 (d/'result.json').write_text(json.dumps(json.loads((P/(id+'.json')).read_text()),separators=(',',':'))+'\n')
 n=size(d);summary[id]={'bytes':n,'eligible':n<=60219,'weightsSha256':hashlib.sha256(b).hexdigest(),'rawWeightBytes':len(b),'packedWeightBytes':len(z)};print(id,summary[id])
(P/'pack-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n')
