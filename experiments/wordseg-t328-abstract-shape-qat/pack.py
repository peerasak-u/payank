import pathlib,collections,struct,math,json,shutil,hashlib
P=pathlib.Path.cwd();M=4096;L=1<<23;out={}
for f in sorted(list(P.glob('add-*-ep4.bin'))+list(P.glob('replace-*-ep4.bin'))):
 arm=f.name.split('-')[0];assert arm in ('add','replace');width=20
 b=f.read_bytes();assert len(b)==8+(1<<width)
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
 d=P/'packages'/f.stem;shutil.copytree(P/'../rebuild/template-20',d,dirs_exist_ok=True);(d/'weights.rans').write_bytes(packed)
 shutil.copyfile(P/f'runtime-{arm}/runtime.br',d/'runtime.br')
 cfg=json.load(open(f.with_suffix('.json')));assert cfg.pop('bits')==width;cfg['threshold']=-.3;(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 q=P/'plain'/f.stem;shutil.copytree(d,q,dirs_exist_ok=True);(q/'runtime.mjs').write_bytes((P/f'runtime-{arm}/runtime.mjs').read_bytes());(q/'runtime.br').unlink()
 out[f.stem]={'arm':arm,'width':width,'bytes':sum(p.stat().st_size for p in d.iterdir()),'weightBytes':len(packed),'freq':freq,'counts':[count[i]for i in range(8)],'plainBytes':sum(p.stat().st_size for p in q.iterdir()),'decodedBytes':len(symbols),'rawSha256':hashlib.sha256(b).hexdigest()}
assert len(out)==12
(P/'pack-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print({k:v['bytes']for k,v in out.items()})
