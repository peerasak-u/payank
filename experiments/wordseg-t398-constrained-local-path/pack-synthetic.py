import json,pathlib,shutil,numpy as np,collections,math,struct
P=pathlib.Path('.');R=pathlib.Path('../T393-adjacent-word-compatibility');lev=np.asarray([-127,-80,-48,-24,0,16,32,64],dtype=np.int8);M=4096;L=1<<23
def pack(a):
 lookup={int(x):i for i,x in enumerate(lev)};symbols=bytes(lookup[int(x)]for x in a);count=collections.Counter(symbols);target=[count[i]*M/len(symbols)for i in range(8)];freq=[max(1,math.floor(v))for v in target]
 while sum(freq)<M:freq[max(range(8),key=lambda i:target[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(8)if freq[i]>1),key=lambda i:freq[i]-target[i])]-=1
 cum=[sum(freq[:i])for i in range(8)];state=L;z=bytearray()
 for s in reversed(symbols):
  fr=freq[s];limit=((L>>12)<<8)*fr
  while state>=limit:z.append(state&255);state>>=8
  state=(state//fr)*M+(state%fr)+cum[s]
 return lev.tobytes()+struct.pack('<I8HI',len(symbols),*freq,state)+bytes(reversed(z))
for p in ['6101','7103','rounded']:
 for f in range(3):
  a=np.fromfile(R/f'source{f}-{p}-dense-private.bin',dtype='i1');assert len(a)==1<<20
  cfg=json.load(open(R/f'source{f}-{p}-config.json'));packed=pack(a)
  d=P/f'synthetic-packages/{p}-source{f}-base';shutil.copytree('../rebuild/template-20',d,dirs_exist_ok=True);(d/'weights.rans').write_bytes(packed);(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
  for o in range(3):
   if o==f:continue
   q=P/f'synthetic-packages/{p}-source{f}-outer{o}-candidate';shutil.copytree(d,q,dirs_exist_ok=True);c=cfg.copy();c['head']=json.load(open(f'synthetic-{p}-outer{o}-private.json'));(q/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n')
