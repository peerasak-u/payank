import pathlib,shutil,json,struct
P=pathlib.Path.cwd();T=P.parent/'payank-t57-numeric-structure/packages/file-combo'
for a in sorted((P/'arms').iterdir()):
 for ep in [2,4,8]:
  f=a/f'train-ep{ep}-float-private.f32'
  raw=f.read_bytes();assert len(raw)==(1<<18)*4+4
  d=P/'float-packages'/(a.name+f'-ep{ep}')
  shutil.copytree(T,d,dirs_exist_ok=True)
  p=d/'base/runtime.mjs';s=p.read_text().replace('const MASK=(1<<20)-1;','const MASK=(1<<18)-1;')
  i=s.index('if(weights.length!==');j=s.index('\nfunction boundary',i)
  s=s[:i]+"if(weights.length!==(MASK+1)*4)throw Error('float size');const a=new DataView(weights.buffer,weights.byteOffset,weights.byteLength);const w=i=>a.getFloat32(i*4,true);"+s[j:];p.write_text(s)
  (d/'weights.bin').write_bytes(raw[:-4]);(d/'result.json').write_text(json.dumps({'scale':1.,'bias':struct.unpack('<f',raw[-4:])[0],'threshold':0},separators=(',',':'))+'\n')
