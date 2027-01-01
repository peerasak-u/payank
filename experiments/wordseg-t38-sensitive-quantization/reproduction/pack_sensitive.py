import os,numpy as np,pathlib,shutil,json,hashlib
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));C=pathlib.Path(os.environ['PAYANK_FEATURE_CACHE']);T36=pathlib.Path(os.environ['T36_WORKDIR']);T37=pathlib.Path(os.environ['T37_WORKDIR'])
src=R/'arena-t25-nodict-contrast/package';base=np.frombuffer((src/'base/weights.bin').read_bytes(),np.int8)
code=(T36/'pack.py').read_text().split('def quant(a,b):',1)[1].split('\nvariants=',1)[0]
code=code.replace('hist=np.bincount(a.astype(np.int16)+128,minlength=256).astype(float)','hist=histogram if histogram is not None else np.bincount(a.astype(np.int16)+128,minlength=256).astype(float)')
exec('def quant(a,b,histogram=None):'+code)
x=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);t=np.memmap(T37/'teacher-private.bin',dtype='<u4',mode='r').reshape(-1,3);assert len(x)==len(t)and np.array_equal(x[:,:2],t[:,:2]);scores=t[:,2].copy().view('<f4')
# Empirical diagonal sensitivity of fixed T25 logits on nonbenchmark train positions.
# Near threshold weight = sigmoid derivative; distribute per position over its 41 active hashed features.
count=np.zeros(len(base),np.float64);near=np.zeros(len(base),np.float64)
for j in range(0,len(x),16384):
 f=x[j:j+16384,3:44].ravel();p=1/(1+np.exp(-scores[j:j+16384]));w=np.repeat((4*p*(1-p)).astype(float),41)
 count+=np.bincount(f,minlength=len(base));near+=np.bincount(f,weights=w,minlength=len(base))
# Keep tiny uniform floor for low-activation weights, never use benchmark rows.
mass={'uniform':np.ones(len(base)),'sqrt':np.sqrt(near+0.1),'near':near+.1,'count':np.sqrt(count+.1)}
reader="""export function sparseReader(bytes,bits,n,exceptions){const K=1<<bits,packedLength=Math.ceil(n*bits/8)+1,main=K+packedLength,pad=main&1,offStart=main+pad,blocks=n>>>8,entryStart=offStart+2*(blocks+1);if(bytes.length!==entryStart+2*exceptions)throw Error('sparse shape');
const c=new Int8Array(bytes.buffer,bytes.byteOffset,K),a=new Uint8Array(bytes.buffer,bytes.byteOffset+K,packedLength),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),o=new Uint16Array(blocks+1),e=new Uint16Array(exceptions);
for(let i=0;i<o.length;i++)o[i]=view.getUint16(offStart+2*i,true);for(let i=0;i<e.length;i++)e[i]=view.getUint16(entryStart+2*i,true);
function val(i){const bit=i*bits,j=bit>>>3;return c[((a[j]|(a[j+1]<<8))>>>(bit&7))&(K-1)]}
return i=>{const b=i>>>8,s=i&255;for(let j=o[b],end=o[b+1];j<end;j++){const u=e[j],k=u&255;if(k===s)return (u<<16)>>24;if(k>s)break}return val(i)}}
"""
variants=[]
for b in (2,3,4):
 for m in ('uniform','sqrt','near','count'):
  # all 4-bit controls not needed; use weighted arms at 3 bit and smaller tier.
  if b==4 and m not in('sqrt','near'):continue
  variants.append((b,m,0))
for b,m,ks in [(2,'sqrt',[4096,16384,32768]),(3,'sqrt',[2048,8192,16384]),(3,'uniform',[8192,16384]),(3,'near',[8192])]:
 for k in ks:variants.append((b,m,k))
for bit,method,k in variants:
 name=f'q{bit}-{method}-x{k}';d=P/'packages'/name
 # Use T36 3-bit experts and router for 2/3-bit; 4-bit experts and router for 4-bit.
 ref=T36/'packages'/('b4-all'if bit==4 else 'b3-all');shutil.copytree(ref,d,dirs_exist_ok=True)
 h=np.bincount(base.astype(np.int16)+128,weights=mass[method],minlength=256)
 blob,meta=quant(base,bit,h)
 levels=np.frombuffer(blob[:1<<bit],np.int8);v=np.arange(-128,128,dtype=np.int16);lut=np.argmin(abs(v[:,None]-levels[None,:]),axis=1);recon=levels[lut[base.astype(np.int16)+128]]
 err=(base.astype(np.float64)-recon)**2
 if k:
  importance=(near+.02)*err;ix=np.argpartition(importance,-k)[-k:];ix=np.sort(ix[importance[ix]>0]);kreal=len(ix);assert kreal<=65535
  counts=np.bincount(ix>>8,minlength=len(base)>>8);off=np.r_[0,np.cumsum(counts)].astype('<u2');entries=((base[ix].astype(np.int16)&255)<<8)|(ix&255);entries=entries.astype('<u2')
  blob+=b'\0'*(len(blob)&1)+off.tobytes()+entries.tobytes()
 else:kreal=0
 (d/'base/weights.bin').write_bytes(blob)
 p=d/'base/runtime.mjs';s=p.read_text().replace('reader(weights,3,MASK+1)',f'reader(weights,{bit},MASK+1)').replace('reader(weights,4,MASK+1)',f'reader(weights,{bit},MASK+1)')
 # previous chained replace is safe except 4->4; use specialized reader only for override arm
 if kreal:
  s=s.replace("import{reader}from'../packed.mjs';","import{sparseReader}from'../sparse-reader.mjs';").replace(f'reader(weights,{bit},MASK+1)',f'sparseReader(weights,{bit},MASK+1,{kreal})')
  (d/'sparse-reader.mjs').write_text(reader)
 p.write_text(s)
 # reset threshold to frozen T25; fit follows.
 cfg=json.load(open(src/'result.json'));(d/'result.json').write_text(json.dumps(cfg,indent=2)+'\n')
 total=sum(f.stat().st_size for f in d.rglob('*')if f.is_file());m={'id':name,'bits':[bit,4 if bit==4 else 3,4 if bit==4 else 3],'requestedOverrides':k,'exactOverrides':kreal,'importance':method,'rawBytes':total,'baseBytes':len(blob),'scope':'T26 train-only 41-feature activation counts and T25 centered score; no official access'}
 print(json.dumps(m),flush=True);(P/(name+'.meta.json')).write_text(json.dumps(m,indent=2))
