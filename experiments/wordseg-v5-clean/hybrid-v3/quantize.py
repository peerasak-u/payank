"""Compress already audited V3 gap weights to 4-bit nonuniform codebooks.
No benchmark access. Quantization centers fitted to tensor value histograms only.
"""
import pathlib,numpy as np,json,hashlib
D=pathlib.Path(__file__).parent;B=D/'../../wordseg-v3';B=B.resolve()
f=json.load(open(B/'models/frozen.json'));dev=f['dev'];r=next(x for x in dev['results'] if x['id']==dev['span']['base']);base=next(x for x in json.load(open(B/'base/v2-frozen.json'))['development']['results'] if x['id']=='hybrid256')
meta={'base':{k:base[k] for k in ['n','scale','threshold','useStats']},'mode':r['mode'],'n':r['n'],'scale':r['scale'],'threshold':r['threshold'],'spanN':dev['span']['n'],'spanScale':dev['span']['scale'],'lambda':dev['span']['lambda'],'bias':dev['span']['bias'],'prune':dev['span']['prune'],'arrays':{}}
for name,path,dtype in [('stats',B/'base/stats.bin',np.uint8),('base',B/'base/hybrid256.bin',np.int8),('residual',B/'models'/f"{r['id']}.bin",np.int8),('span',B/'models/gap64.bin',np.int8)]:
 a=np.fromfile(path,dtype=dtype).astype(np.float64);u,n=np.unique(a,return_counts=True)
 # 16 weighted Lloyd centers, explicitly preserve exact zero; sparse large errors stored separately.
 c=np.quantile(a,np.linspace(0,1,16));c[np.argmin(abs(c))]=0
 for _ in range(50):
  m=np.argmin(abs(u[:,None]-c[None,:]),axis=1);z=c.copy()
  for j in range(16):
   if c[j]==0:continue
   s=m==j
   if s.any():z[j]=np.average(u[s],weights=n[s])
  c=np.unique(np.rint(z))
  # split largest-error cluster if duplicate centers appear
  while len(c)<16:
   loss=np.min(abs(u[:,None]-c[None,:]),axis=1)**2*n;c=np.sort(np.append(c,u[np.argmax(loss)]))
  if len(c)>16:raise Exception('centers')
 c=np.sort(c).astype(np.int16);q=np.argmin(abs(a[:,None]-c[None,:]),axis=1).astype(np.uint8);v=c[q]
 # Store sparse exception pairs, 3-byte index + 1-byte original, cap by magnitude.
 # Fixed rule on tensor error independent of any dev/test score.
 idx=np.flatnonzero(abs(a-v)>8);packed=q[::2]|(q[1::2]<<4);b=bytearray(packed.tobytes());
 for i in idx:b.extend(int(i).to_bytes(3,'little'));b.append(int(a[i])&255)
 p=D/(name+'.q4');p.write_bytes(b);meta['arrays'][name]={'n':len(a),'dtype':'u8' if dtype==np.uint8 else 'i8','codebook':c.tolist(),'exceptions':len(idx),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'original_sha256':hashlib.sha256(path.read_bytes()).hexdigest()};print(name,len(a),len(b),len(idx),c,flush=True)
(D/'config.json').write_text(json.dumps(meta,indent=2));print('total',sum(x['bytes'] for x in meta['arrays'].values()))
