import pathlib,json,shutil,struct,re
P=pathlib.Path(__file__).resolve().parent;T=P.parent/'payank-t57-numeric-structure/packages/file-combo'
for f in P.glob('*-ep*.bin'):
 cfg=json.load(open(f.with_suffix('.json')));bits=cfg.pop('bits')
 for fmt in ['packed','float'] if bits<=18 else ['packed']:
  d=P/'teacher-packages'/(f.stem+'-'+fmt);shutil.copytree(T,d,dirs_exist_ok=True)
  p=d/'base/runtime.mjs';s=p.read_text().replace('const MASK=(1<<20)-1;',f'const MASK=(1<<{bits})-1;')
  c=cfg.copy()
  if fmt=='packed':shutil.copyfile(f,d/'weights.bin')
  else:
   raw=(P/(f.stem+'-float-private.f32')).read_bytes();assert len(raw)==(1<<bits)*4+4
   (d/'weights.bin').write_bytes(raw[:-4]);c['scale']=1.;c['bias']=struct.unpack('<f',raw[-4:])[0]
   i=s.index('if(weights.length!==');j=s.index('\nfunction boundary',i);s=s[:i]+"if(weights.length!==(MASK+1)*4)throw Error('float size');const a=new DataView(weights.buffer,weights.byteOffset,weights.byteLength);const w=i=>a.getFloat32(i*4,true);"+s[j:]
  p.write_text(s)
  (d/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n')
