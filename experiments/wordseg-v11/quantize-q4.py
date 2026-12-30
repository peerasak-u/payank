"""Groupwise 4-bit quantization of frozen int8-exported tensors; no data fitting."""
import pathlib,json,sys,hashlib,numpy as np,gzip
M=pathlib.Path('models');G=64
for id in sys.argv[1:]:
 c=json.load(open(M/(id+'.json')));orig=(M/(id+'.bin')).read_bytes();out=bytearray();tensors={}
 for k,t in c['tensors'].items():
  offset=t['offset'];n=t['n']
  if t['type']=='f32':
   raw=orig[offset:offset+n*4];tt={**t,'offset':len(out)};out.extend(raw);tensors[k]=tt;continue
  assert t['type']=='i8';a=np.frombuffer(orig,dtype=np.int8,count=n,offset=offset).astype(np.float32)*np.float32(t['scale'])
  padded=np.pad(a,(0,(-n)%G)).reshape(-1,G);sc=np.maximum(np.max(abs(padded),axis=1)/7,1e-12).astype('<f4')
  q=np.clip(np.rint(padded/sc[:,None]),-7,7).astype(np.int8).reshape(-1)+8
  q=q.astype(np.uint8);packed=q[::2]|(q[1::2]<<4);tt={'offset':len(out),'n':n,'shape':t['shape'],'type':'q4g64','group':G};out.extend(packed.tobytes());tt['scaleOffset']=len(out);out.extend(sc.tobytes());tensors[k]=tt
 c.update(id=id+'-q4',tensors=tensors,bytes=len(out),gzipBytes=len(gzip.compress(out)),sha256=hashlib.sha256(out).hexdigest(),quantization='groupwise signed 4-bit, groups 64, float32 scale, f32 biases')
 (M/(id+'-q4.bin')).write_bytes(out);(M/(id+'-q4.json')).write_text(json.dumps(c,indent=2));print(id,len(orig),len(out))
