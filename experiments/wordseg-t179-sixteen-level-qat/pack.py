import pathlib,collections,struct,math,json,shutil,hashlib
P=pathlib.Path.cwd();M=4096;L=1<<23;out={}
def pack(f,n,template,plainRuntime,d,q):
 b=f.read_bytes();assert len(b)==n+(1<<18);lev=b[:n];symbols=b[n:];assert max(symbols)<n
 count=collections.Counter(symbols);target=[count[i]*M/len(symbols)for i in range(n)];freq=[max(1,math.floor(v))for v in target]
 while sum(freq)<M:freq[max(range(n),key=lambda i:target[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(n)if freq[i]>1),key=lambda i:freq[i]-target[i])]-=1
 cum=[sum(freq[:i])for i in range(n)];state=L;z=bytearray()
 for s in reversed(symbols):
  fr=freq[s];limit=((L>>12)<<8)*fr
  while state>=limit:z.append(state&255);state>>=8
  state=(state//fr)*M+(state%fr)+cum[s]
 packed=lev+struct.pack('<I'+str(n)+'HI',len(symbols),*freq,state)+bytes(reversed(z))
 shutil.copytree(template,d,dirs_exist_ok=True);(d/'weights.rans').write_bytes(packed);cfg=json.load(open(f.with_suffix('.json')));assert cfg.pop('bits')==18;cfg['threshold']=-.3;(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 shutil.copytree(d,q,dirs_exist_ok=True);(q/'runtime.mjs').write_bytes(plainRuntime.read_bytes());(q/'runtime.br').unlink()
 return{'bytes':sum(x.stat().st_size for x in d.iterdir()),'weightBytes':len(packed),'freq':freq,'counts':[count[i]for i in range(n)],'rawSHA256':hashlib.sha256(b).hexdigest()}
for f in sorted(P.glob('p*-ep*.bin')):
 if f.name.endswith(('-ep2.bin','-ep4.bin')):out['16-'+f.stem]=pack(f,16,P/'template',P/'plain-runtime.mjs',P/'packages'/f.stem,P/'plain'/f.stem)
for f in sorted(P.glob('control8-p10-*-ep*.bin')):
 if f.name.endswith(('-ep2.bin','-ep4.bin')):
  k=f.stem.removeprefix('control8-');out['8-'+k]=pack(f,8,P.parent/'payank-t176-eight-level-qat/template',P.parent/'payank-t176-eight-level-qat/plain-runtime.mjs',P/'packages8'/k,P/'plain8'/k)
assert len(out)==12
(P/'pack-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print({k:v['bytes']for k,v in out.items()})
