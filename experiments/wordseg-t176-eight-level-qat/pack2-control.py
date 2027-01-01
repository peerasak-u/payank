import pathlib,collections,struct,math,json,shutil,hashlib
P=pathlib.Path.cwd();M=4096;L=1<<23;out={};template=P.parent/'payank-t175-lossless-assets/packages/full-br'
for f in sorted((P/'control2bit').glob('p*-ep*.bin')):
 if not(f.name.endswith('-ep2.bin')or f.name.endswith('-ep4.bin')):continue
 b=f.read_bytes();assert len(b)==65541
 symbols=[(v>>s)&3 for v in b[4:-1]for s in (0,2,4,6)]
 count=collections.Counter(symbols);target=[count[i]*M/len(symbols)for i in range(4)];freq=[max(1,math.floor(t))for t in target]
 while sum(freq)<M:freq[max(range(4),key=lambda i:target[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(4)if freq[i]>1),key=lambda i:freq[i]-target[i])]-=1
 cum=[sum(freq[:i])for i in range(4)];state=L;z=bytearray()
 for s in reversed(symbols):
  fr=freq[s];limit=((L>>12)<<8)*fr
  while state>=limit:z.append(state&255);state>>=8
  state=(state//fr)*M+(state%fr)+cum[s]
 packed=b[:4]+struct.pack('<I4H',len(symbols),*freq)+b[-1:]+struct.pack('<I',state)+bytes(reversed(z))
 d=P/'packages2'/f.stem;shutil.copytree(template,d,dirs_exist_ok=True);(d/'weights.rans').write_bytes(packed)
 cfg=json.load(open(f.with_suffix('.json')));assert cfg.pop('bits')==18;cfg['threshold']=-.3;(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 out[f.stem]={'bytes':sum(p.stat().st_size for p in d.iterdir()),'weightBytes':len(packed),'freq':freq,'counts':[count[i]for i in range(4)],'rawSha256':hashlib.sha256(b).hexdigest()}
assert len(out)==8
(P/'pack2-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print({k:v['bytes']for k,v in out.items()})
