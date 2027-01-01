import os,numpy as np, pathlib,json,shutil,hashlib,sys
P=pathlib.Path(__file__).resolve().parent
src=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(P)))/'arena-t25-nodict-contrast/package'
# Minimum weighted SSE over contiguous integer bins. No training, fit or benchmark data.
def quant(a,b):
    q=1<<b; vals=np.arange(-128,128,dtype=np.float64); hist=np.bincount(a.astype(np.int16)+128,minlength=256).astype(float)
    idx=np.flatnonzero(hist);v=vals[idx];h=hist[idx];n=len(v)
    m=np.r_[0,np.cumsum(h)];s=np.r_[0,np.cumsum(h*v)];s2=np.r_[0,np.cumsum(h*v*v)]
    c=np.empty((n,n+1));means=np.empty((n,n+1))
    for i in range(n):
        j=np.arange(i+1,n+1);mass=m[j]-m[i];su=s[j]-s[i];mu=np.rint(su/mass)
        c[i,j]=s2[j]-s2[i]-2*mu*su+mu*mu*mass;means[i,j]=mu
    dp=np.full(n+1,np.inf);dp[0]=0;parents=[]
    for k in range(1,min(q,n)+1):
        z=np.full(n+1,np.inf);pa=np.zeros(n+1,np.int32)
        for j in range(k,n+1):
            a0=dp[k-1:j]+c[k-1:j,j];i=int(a0.argmin())+k-1;z[j]=a0[i-k+1];pa[j]=i
        dp=z;parents.append(pa)
    centers=[];j=n
    for pa in parents[::-1]:
        i=pa[j];centers.append(means[i,j]);j=i
    centers=np.array(centers[::-1],np.int8)
    # Quantize every integer by closest representative; deterministic tie toward smaller value.
    lut=np.abs(vals[:,None]-centers[None,:]).argmin(1).astype(np.uint8)
    ids=lut[a.astype(np.int16)+128]
    table=np.zeros(q,np.int8);table[:len(centers)]=centers
    # fixed-width random access bit packing, no expansion at runtime
    off=np.arange(len(ids),dtype=np.uint64)*b; packed=np.zeros((len(ids)*b+7)//8+1,np.uint8)
    i=off//8;sh=(off%8).astype(np.uint16);v=ids.astype(np.uint16)<<sh
    np.bitwise_or.at(packed,i,(v&255).astype(np.uint8));np.bitwise_or.at(packed,i+1,(v>>8).astype(np.uint8))
    recon=table[ids];assert np.array_equal(recon,table[((packed[i].astype(np.uint16)|(packed[i+1].astype(np.uint16)<<8))>>sh)&(q-1)])
    return table.tobytes()+packed.tobytes(),{'bits':b,'levels':centers.tolist(),'mse':float(np.mean((a.astype(float)-recon.astype(float))**2)),'bytes':len(table)+len(packed)}
variants={f'b{b}-base':(b,8,8)for b in (2,3,4,5,6,7)}
variants.update({f'b{b}-all':(b,b,b)for b in(2,3,4,5,6,7)})
variants['b8-exact']=(8,8,8)
weights=['base/weights.bin','experts.bin','router.bin'];cache={}
for f in weights:
 a=np.frombuffer((src/f).read_bytes(),np.int8)
 for bit in range(2,9):cache[f,bit]=quant(a,bit)if bit!=8 else (a.tobytes(),{'bits':8,'bytes':len(a),'mse':0})
reader="""export function reader(bytes,bits,n){if(bits===8){if(bytes.length!==n)throw Error('size');const a=new Int8Array(bytes.buffer,bytes.byteOffset,bytes.length);return i=>a[i]}
const size=1<<bits;if(bytes.length!==size+Math.ceil(n*bits/8)+1)throw Error('packed size');const c=new Int8Array(bytes.buffer,bytes.byteOffset,size),a=new Uint8Array(bytes.buffer,bytes.byteOffset+size,bytes.length-size);
if(bits===4)return i=>c[(a[i>>>1]>>>((i&1)<<2))&15];if(bits===2)return i=>c[(a[i>>>2]>>>((i&3)<<1))&3];
return i=>{const bit=i*bits,j=bit>>>3;return c[((a[j]|(a[j+1]<<8))>>>(bit&7))&(size-1)]}}
"""
for name,bits in variants.items():
 d=P/'packages'/name
 shutil.copytree(src,d,dirs_exist_ok=True)
 for f,bit in zip(weights,bits):
  b,meta=cache[f,bit];(d/f).write_bytes(b)
 # preserve exact float64 abbreviation classifier values; binary instead of JSON.
 a=json.load(open(d/'abbr-model.json'));v=[v for mat in a['weights'] for row in mat for v in row]+[v for row in a['biases'] for v in row]
 np.asarray(v,dtype='<f8').tofile(d/'abbr-model.bin');(d/'abbr-model.json').unlink()
 p=d/'learned-abbr.mjs';s=p.read_text();s=s.replace("const cfg=JSON.parse(fs.readFileSync(new URL('./abbr-model.json',import.meta.url))),w=cfg.weights,b=cfg.biases;","const raw=fs.readFileSync(new URL('./abbr-model.bin',import.meta.url)),v=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);let at=0;const next=()=>{const x=v.getFloat64(at,true);at+=8;return x};const w=[Array.from({length:80},()=>Array.from({length:16},next)),Array.from({length:16},()=>[next()])],b=[Array.from({length:16},next),[next()]];if(at!==raw.length)throw Error('abbr size');")
 p.write_text(s)
 (d/'packed.mjs').write_text(reader)
 p=d/'base/runtime.mjs';s=p.read_text();s="import{reader}from'../packed.mjs';\n"+s;s=s.replace("const w=new Int8Array(weights.buffer,weights.byteOffset,weights.length);if(w.length!==MASK+1)throw Error('model size');",f"const w=reader(weights,{bits[0]},MASK+1);")
 # weights accesses are simple w[h(...)].
 import re
 while 'w[' in s:
  st=s.index('w[');i=st+2;depth=1
  while depth:
   depth+=(s[i]=='[')-(s[i]==']');i+=1
  s=s[:st]+'w('+s[st+2:i-1]+')'+s[i:]
 assert 'w['not in s
 p.write_text(s)
 p=d/'runtime.mjs';s=p.read_text();s="import{reader}from'./packed.mjs';\n"+s;s=s.replace("const E=new Int8Array(ew.buffer,ew.byteOffset,ew.length),G=new Int8Array(rw.buffer,rw.byteOffset,rw.length),base=createModel(baseCfg,bw);\n if(E.length!==4*H||G.length!==4*R)throw Error('size');",f"const E=reader(ew,{bits[1]},4*H),G=reader(rw,{bits[2]},4*R),base=createModel(baseCfg,bw);")
 s=s.replace('E[k*H+f]','E(k*H+f)').replace('G[k*R+(f&(R-1))]','G(k*R+(f&(R-1)))');assert 'E[k' not in s
 p.write_text(s)
 meta={'id':name,'bits':bits,'rawBytes':sum(f.stat().st_size for f in d.rglob('*') if f.is_file()),'quantization':{f:cache[f,b][1]for f,b in zip(weights,bits)}}
 print(json.dumps(meta),flush=True);(P/(name+'.meta.json')).write_text(json.dumps(meta,indent=2))
