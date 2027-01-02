import pathlib,collections,struct,math,json,shutil,hashlib,numpy as np
P=pathlib.Path.cwd();M=4096;L=1<<23;out={}
for f in sorted((P/'../T274-width-oof').glob('b20-f*-ep4.bin')):
 if not(f.name.endswith('-ep2.bin')or f.name.endswith('-ep4.bin')):continue
 bits=20;b=f.read_bytes();assert len(b)==8+(1<<bits)
 lev=b[:8];symbols=b[8:];assert max(symbols)<8
 count=collections.Counter(symbols);target=[count[i]*M/len(symbols)for i in range(8)];freq=[max(1,math.floor(v))for v in target]
 while sum(freq)<M:freq[max(range(8),key=lambda i:target[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(8)if freq[i]>1),key=lambda i:freq[i]-target[i])]-=1
 cum=[sum(freq[:i])for i in range(8)];state=L;z=bytearray()
 for s in reversed(symbols):
  fr=freq[s];limit=((L>>12)<<8)*fr
  while state>=limit:z.append(state&255);state>>=8
  state=(state//fr)*M+(state%fr)+cum[s]
 packed=lev+struct.pack('<I8HI',len(symbols),*freq,state)+bytes(reversed(z))
 d=P/'packages'/f.stem;shutil.copytree(P/'../rebuild'/f'template-{bits}',d,dirs_exist_ok=True);(d/'weights.rans').write_bytes(packed)
 cfg=json.load(open(f.with_suffix('.json')));assert cfg.pop('bits')==bits;cfg['threshold']=-.3;cfg['chain']=json.load(open(f.stem.replace('b20','theta').replace('-ep4','')+'.json'));assert len(cfg['chain'])==24;shutil.copyfile(P/'runtime/runtime.br',d/'runtime.br');(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 q=P/'plain'/f.stem;shutil.copytree(d,q,dirs_exist_ok=True);(q/'runtime.mjs').write_bytes((P/'runtime/runtime.mjs').read_bytes());(q/'runtime.br').unlink()
 out[f.stem]={'bytes':sum(p.stat().st_size for p in d.iterdir()),'weightBytes':len(packed),'freq':freq,'counts':[count[i]for i in range(8)],'plainBytes':sum(p.stat().st_size for p in q.iterdir()),'rawSha256':hashlib.sha256(b).hexdigest()}
assert len(out)==6
(P/'pack-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print({k:v['bytes']for k,v in out.items()})
