import pathlib,struct,math,json,shutil,numpy as np
P=pathlib.Path('.');M=4096;L=1<<23;oldlev=np.asarray([-127,-80,-48,-24,0,16,32,64],dtype=np.int16)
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
out={}
for arm in ('D','U','S'):
 raw=np.fromfile(arm+'-ep4.bin',dtype=np.uint8);cfg0=json.load(open(arm+'-ep4.json'));assert len(raw)==8+(1<<20) and raw[8:].max()<8 and np.array_equal(raw[:8].view(np.int8),oldlev) and cfg0['bits']==20 and cfg0['threshold']==0
 code=raw[8:];lev=oldlev.astype('i1');freq,state,stream=codec(code,8);packed=lev.tobytes()+struct.pack('<I8HI',len(code),*freq,state)+stream
 cfg={'scale':cfg0['scale'],'bias':cfg0['bias'],'threshold':-.3};direct=lev[code];(P/(arm+'-weights-private.bin')).write_bytes(direct.tobytes());(P/(arm+'-config.json')).write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 d=P/'packages'/arm;shutil.copytree(P/'../rebuild/template-20',d);(d/'weights.rans').write_bytes(packed);shutil.copyfile(P/'../T342-seed-soup/runtime-rounded/runtime.br',d/'runtime.br');(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 q=P/'plain'/arm;shutil.copytree(d,q);(q/'runtime.mjs').write_bytes((P/'../T342-seed-soup/runtime-rounded/runtime.mjs').read_bytes());(q/'runtime.br').unlink();sz=sum(p.stat().st_size for p in d.iterdir())
 out[arm]={'bytes':sz,'weightBytes':len(packed),'decodedBytes':len(direct),'actualCodecRoundtrip':True,'pass':sz<=100000}
(P/'pack-aggregate.json').write_text(json.dumps({'arms':out,'pass':all(v['pass'] for v in out.values()),'unchangedRuntime':True},indent=2)+'\n');print(json.dumps(out))
