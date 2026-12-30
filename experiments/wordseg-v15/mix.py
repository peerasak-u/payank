import pathlib,json,hashlib,gzip
M=pathlib.Path('models')
for id in ('v8','v9cascade'):
 c=json.load(open(M/(id+'.json')));q=json.load(open(M/(id+'-q4.json')));a=(M/(id+'.bin')).read_bytes();b=(M/(id+'-q4.bin')).read_bytes()
 for mode in ('stem','blocks'):
  out=bytearray();tensors={}
  for k,t in c['tensors'].items():
   original=t['type']=='f32' or (mode=='stem' and k.startswith(('conv3.','conv5.','proj.','out.','morph.'))) or (mode=='blocks' and k.startswith('blocks.'))
   if original:
    raw=a[t['offset']:t['offset']+t['n']*(4 if t['type']=='f32' else 1)];tt={**t,'offset':len(out)};out.extend(raw)
   else:
    r=q['tensors'][k];assert r['type']=='q4g64';ng=(r['n']+63)//64;tt={**r,'offset':len(out)};out.extend(b[r['offset']:r['offset']+ng*32]);tt['scaleOffset']=len(out);out.extend(b[r['scaleOffset']:r['scaleOffset']+ng*4])
   tensors[k]=tt
  m=id+'-'+mode
  d={**c,'id':m,'tensors':tensors,'bytes':len(out),'gzipBytes':len(gzip.compress(out)),'sha256':hashlib.sha256(out).hexdigest(),'quantization':'Q4 group64 + selected original Q8 '+mode}
  (M/(m+'.bin')).write_bytes(out);(M/(m+'.json')).write_text(json.dumps(d,indent=2));print(m,len(out))
