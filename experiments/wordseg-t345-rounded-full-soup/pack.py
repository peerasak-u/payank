import pathlib,collections,struct,math,json,shutil,numpy as np,hashlib
P=pathlib.Path('.')
M=4096;L=1<<23;oldlev=np.asarray([-127,-80,-48,-24,0,16,32,64],dtype=np.int16)
out={}
def codec(symbols,k):
 assert symbols.dtype==np.uint8 and symbols.max()<k
 count=np.bincount(symbols,minlength=k);target=count*M/len(symbols);freq=[max(1,math.floor(v))for v in target]
 while sum(freq)<M:freq[max(range(k),key=lambda i:target[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(k)if freq[i]>1),key=lambda i:freq[i]-target[i])]-=1
 cum=[sum(freq[:i])for i in range(k)];state=L;z=bytearray()
 for s in reversed(symbols.tobytes()):
  fr=freq[s];limit=((L>>12)<<8)*fr
  while state>=limit:z.append(state&255);state>>=8
  state=(state//fr)*M+(state%fr)+cum[s]
 stream=bytes(reversed(z))
 lut=[i for i,fr in enumerate(freq)for _ in range(fr)];decoded=bytearray();off=0;dstate=state
 for _ in range(len(symbols)):
  slot=dstate&(M-1);s=lut[slot];dstate=freq[s]*(dstate>>12)+slot-cum[s]
  while dstate<L:dstate=(dstate<<8)|stream[off];off+=1
  decoded.append(s)
 assert bytes(decoded)==symbols.tobytes() and off==len(stream) and dstate==L
 return freq,state,stream
vals=[];cfgs=[]
for seed in (6101,7103):
 stem=P/f'full-s{seed}-ep4';raw=np.fromfile(str(stem)+'.bin',dtype=np.uint8)
 assert len(raw)==8+(1<<20) and raw[8:].max()<8 and np.array_equal(raw[:8].view(np.int8),oldlev)
 cfg=json.load(open(str(stem)+'.json'));assert cfg['bits']==20
 vals.append(oldlev[raw[8:]]);cfgs.append(cfg)
assert cfgs[0]['scale']==cfgs[1]['scale'] and cfgs[0]['threshold']==cfgs[1]['threshold']==0
scale=cfgs[0]['scale'];bias=(cfgs[0]['bias']+cfgs[1]['bias'])/2
sums=vals[0]+vals[1];assert sums.min()>=-254 and sums.max()<=128
levels,symbols=np.unique(sums,return_inverse=True)
table={int(v):min(range(8),key=lambda i:(abs(int(v)-2*int(oldlev[i])),abs(int(oldlev[i])),int(oldlev[i])))for v in levels}
code=np.asarray([table[int(v)]for v in levels],dtype=np.uint8)[symbols]
lev=oldlev.astype('i1');freq,state,stream=codec(code,8)
packed=lev.tobytes()+struct.pack('<I8HI',len(sums),*freq,state)+stream
direct=lev[code];cfg={'scale':scale,'bias':bias,'threshold':-.3}
(P/'rounded-full-weights-private.bin').write_bytes(direct.tobytes())
(P/'rounded-full-config.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
d=P/'package';shutil.copytree(P/'../rebuild/template-20',d,dirs_exist_ok=False)
# Byte-identical runtime to T342 rounded arm.
assert (d/'runtime.br').read_bytes()==(P/'../T342-seed-soup/runtime-rounded/runtime.br').read_bytes()
(d/'weights.rans').write_bytes(packed);(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
q=P/'plain';shutil.copytree(d,q,dirs_exist_ok=False)
(q/'runtime.mjs').write_bytes((P/'../T342-seed-soup/runtime-rounded/runtime.mjs').read_bytes());(q/'runtime.br').unlink()
out={'scope':'Fixed equal-seed nearest 3bit soup from two complete full fits; same T342 tie rule, no tuning.','bytes':sum(p.stat().st_size for p in d.iterdir()),'weightBytes':len(packed),'decodedBytes':direct.nbytes,'counts':np.bincount(code,minlength=8).tolist(),'rawWeightIntegerRoundtrip':True,'nonzeroMeanQuantErrorBins':int((2*direct.astype(np.int16)!=sums).sum()),'meanAbsCodeQuantError':float(np.abs(direct.astype(np.float64)-sums/2).mean()),'cap':sum(p.stat().st_size for p in d.iterdir())<=100000}
(P/'pack-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
