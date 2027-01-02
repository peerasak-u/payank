import pathlib,collections,struct,math,json,shutil,numpy as np,hashlib
P=pathlib.Path('.');T=pathlib.Path('../T278-nested-distill-oof');N=pathlib.Path('.')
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
for arm in ('natural','oldcombo','paired','combined'):
 for fold in range(3):
  vals=[];cfgs=[]
  for seed in (6101,7103):
   stem=({'base':T/f'weighted-f{fold}-s{seed}-ep4','natural':P/f'../T341-combined-natural-nested/new-f{fold}-s{seed}-ep4','oldcombo':P/f'../T349-natural-span-combine/combined-f{fold}-s{seed}-ep4','paired':P/f'../T351-precision-span-pairs/paired-f{fold}-s{seed}-ep4','combined':N/f'combined-f{fold}-s{seed}-ep4'}[arm])
   raw=np.fromfile(str(stem)+'.bin',dtype=np.uint8);assert len(raw)==8+(1<<20) and raw[8:].max()<8 and np.array_equal(raw[:8].view(np.int8),oldlev)
   cfg=json.load(open(str(stem)+'.json'));assert cfg['bits']==20
   vals.append(oldlev[raw[8:]]);cfgs.append(cfg)
  assert cfgs[0]['scale']==cfgs[1]['scale'] and cfgs[0]['threshold']==cfgs[1]['threshold']==0
  scale=cfgs[0]['scale'];bias=(cfgs[0]['bias']+cfgs[1]['bias'])/2
  sums=vals[0]+vals[1];assert sums.min()>=-254 and sums.max()<=128
  # Integer identical two-seed soup: exact sum uses all possible pair additions (including unused levels omitted).
  levels,symbols=np.unique(sums,return_inverse=True);assert len(levels)<=36
  # Predeclare nearest mean quantization, no error fit. Resolve ties by smallest abs then lower signed level.
  table={int(v):min(range(8),key=lambda i:(abs(int(v)-2*int(oldlev[i])),abs(int(oldlev[i])),int(oldlev[i])))for v in levels}
  round_symbols=np.asarray([table[int(v)]for v in levels],dtype=np.uint8)[symbols]
  for mode in ('rounded',):
   tag=f'{mode}-{arm}-f{fold}'
   if mode=='exact':
    code=symbols.astype(np.uint8);lev=levels.astype('<i2');k=len(lev);freq,state,stream=codec(code,k)
    packed=struct.pack('<IH',len(sums),k)+lev.tobytes()+struct.pack('<'+'H'*k,*freq)+struct.pack('<I',state)+stream
    direct=sums.astype('<i2');cfg={'scale':scale/2,'bias':bias,'threshold':-.3}
   else:
    code=round_symbols;lev=oldlev.astype('i1');k=8;freq,state,stream=codec(code,k)
    packed=lev.tobytes()+struct.pack('<I8HI',len(sums),*freq,state)+stream
    direct=lev[code];cfg={'scale':scale,'bias':bias,'threshold':-.3}
   assert np.array_equal(direct,lev[code])
   (P/(tag+'-weights-private.bin')).write_bytes(direct.tobytes())
   (P/(tag+'-config.json')).write_text(json.dumps(cfg,separators=(',',':'))+'\n')
   d=P/'packages'/tag;shutil.copytree(P/'../rebuild/template-20',d,dirs_exist_ok=True)
   (d/'weights.rans').write_bytes(packed);shutil.copyfile(P/f'runtime-{mode}/runtime.br',d/'runtime.br');(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
   q=P/'plain'/tag;shutil.copytree(d,q,dirs_exist_ok=True);(q/'runtime.mjs').write_bytes((P/f'runtime-{mode}/runtime.mjs').read_bytes());(q/'runtime.br').unlink()
   out[tag]={'arm':arm,'mode':mode,'fold':fold,'bytes':sum(p.stat().st_size for p in d.iterdir()),'weightBytes':len(packed),'decodedBytes':direct.nbytes,'alphabetLevels':k,'counts':np.bincount(code,minlength=k).tolist(),'rawWeightIntegerRoundtrip':True,'nonzeroMeanQuantErrorBins':int((2*direct.astype(np.int16)!=sums).sum()) if mode=='rounded' else 0,'meanAbsCodeQuantError':float(np.abs(direct.astype(np.float64)-sums/2).mean()) if mode=='rounded' else 0}
assert len(out)==12
(P/'pack-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print({k:v['bytes']for k,v in out.items()})
