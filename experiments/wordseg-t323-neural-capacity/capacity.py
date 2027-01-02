"""Calculate exact fold-b18 rANS stream payload lengths; no promotion or runtime package claim."""
import collections as C, math, pathlib, json, struct, numpy as np
P=pathlib.Path('.');R=P/'../T274-width-oof';M=4096;L=1<<23
out={}
for f in sorted(R.glob('b18-*-ep4.bin')):
 b=f.read_bytes();assert len(b)==8+(1<<18);lev,symbols=b[:8],b[8:];count=C.Counter(symbols)
 target=[count[i]*M/len(symbols)for i in range(8)];freq=[max(1,math.floor(v))for v in target]
 while sum(freq)<M:freq[max(range(8),key=lambda i:target[i]-freq[i])]+=1
 while sum(freq)>M:freq[max((i for i in range(8)if freq[i]>1),key=lambda i:freq[i]-target[i])]-=1
 cum=[sum(freq[:i])for i in range(8)]; state=L;z=bytearray()
 for s in reversed(symbols):
  fr=freq[s];limit=((L>>12)<<8)*fr
  while state>=limit:z.append(state&255);state>>=8
  state=(state//fr)*M+(state%fr)+cum[s]
 packed=lev+struct.pack('<I8HI',len(symbols),*freq,state)+bytes(reversed(z))
 # Verify roundtrip in memory.
 decfreq=[i for i,fr in enumerate(freq)for _ in range(fr)];decoded=bytearray();off=32
 for _ in range(len(symbols)):
  slot=state&(M-1);s=decfreq[slot];state=freq[s]*(state>>12)+slot-cum[s]
  while state<L:
   state=(state<<8)|packed[off];off+=1
  decoded.append(s)
 assert decoded==symbols and off==len(packed)
 cfg=json.loads(f.with_suffix('.json').read_text());assert cfg.pop('bits')==18;cfg['threshold']=-.3
 sparse_config=len((json.dumps(cfg,separators=(',',':'))+'\n').encode())
 sparse_abbr=(R/'runtime-18/abbr-model.br').stat().st_size
 sparse_runtime=(R/'runtime-18/runtime.mjs').stat().st_size
 neural_raw=20257+23*4
 out[f.stem]={'rANSBytes':len(packed),'decodedHashWeightsBytes':len(symbols),'configBytes':sparse_config,'abbrBytes':sparse_abbr,'plainSparseRuntimeBytes':sparse_runtime,'int8ExpertArraysAndScalesBytes':neural_raw,'sumOfComponentsExcludingNeuralRuntimeAndLoader':len(packed)+sparse_config+sparse_abbr+sparse_runtime+neural_raw,'rANSRoundtrip':True}
assert len(out)==6
obj={'scope':'Measured rANS streams of existing outer-fold b18 checkpoint, actual component sum; not full-model/inference-runtime size proof. Neural runtime/loader overhead not implemented.','B18AndCNN32Components':out,'cnn32':{'params':20257,'scales':23,'rawInt8PlusFloatScalesBytes':20349,'nominalMACPerThaiRunPosition':16800},'cnn16':{'params':6033,'scales':23,'rawInt8PlusFloatScalesBytes':6125,'nominalMACPerThaiRunPosition':4304}}
(P/'capacity-aggregate.json').write_text(json.dumps(obj,indent=2)+'\n')
print(json.dumps(obj,indent=2))
