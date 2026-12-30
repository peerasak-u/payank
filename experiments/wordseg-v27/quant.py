import pathlib,json,hashlib,gzip,numpy as np
M=pathlib.Path('models');id='v23';c=json.load(open(M/(id+'.json')));q=json.load(open(M/(id+'-q4.json')));a=(M/(id+'.bin')).read_bytes();b=(M/(id+'-q4.bin')).read_bytes()
for mode in ['g32','stem','blocks','both']:
 out=bytearray();tensors={}
 for k,t in c['tensors'].items():
  stem=k.startswith(('conv3.','conv5.','proj.','out.','morph.'));block=k.startswith('blocks.')
  original=t['type']=='f32' or mode=='stem' and stem or mode=='blocks' and block or mode=='both' and (stem or block)
  if original:
   raw=a[t['offset']:t['offset']+t['n']*(4 if t['type']=='f32' else 1)];tt={**t,'offset':len(out)};out.extend(raw)
  elif mode=='g32':
   g=32;n=t['n'];u=np.frombuffer(a,dtype=np.int8,count=n,offset=t['offset']).astype(np.float32)*np.float32(t['scale']);pad=np.pad(u,(0,(-n)%g)).reshape(-1,g)
   sc=np.maximum(np.max(abs(pad),axis=1)/7,1e-12).astype('<f4');z=(np.clip(np.rint(pad/sc[:,None]),-7,7).astype(np.int8).reshape(-1)+8).astype(np.uint8)
   packed=z[::2]|(z[1::2]<<4);tt={'offset':len(out),'n':n,'shape':t['shape'],'type':'q4g64','group':g};out.extend(packed.tobytes());tt['scaleOffset']=len(out);out.extend(sc.tobytes())
  else:
   r=q['tensors'][k];g=r['group'];ng=(r['n']+g-1)//g;tt={**r,'offset':len(out)};out.extend(b[r['offset']:r['offset']+ng*g//2]);tt['scaleOffset']=len(out);out.extend(b[r['scaleOffset']:r['scaleOffset']+ng*4])
  tensors[k]=tt
 m=id+'-'+mode;d={**c,'id':m,'tensors':tensors,'bytes':len(out),'gzipBytes':len(gzip.compress(out)),'sha256':hashlib.sha256(out).hexdigest(),'quantization':'wide precision '+mode}
 (M/(m+'.bin')).write_bytes(out);(M/(m+'.json')).write_text(json.dumps(d,indent=2));print(m,len(out))
