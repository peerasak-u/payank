import pathlib,json,shutil,struct
from static_runtime import specialize
P=pathlib.Path.cwd();T=P.parent/'payank-t57-numeric-structure/packages/file-combo'
for f in P.glob('*-ep8-float-private.f32'):
 name=f.name.removesuffix('-float-private.f32')
 d=P/'teachers'/name;shutil.copytree(T,d,dirs_exist_ok=True)
 p=d/'base/runtime.mjs';s=p.read_text().replace('const MASK=(1<<20)-1;','const MASK=(1<<18)-1;')
 raw=f.read_bytes();assert len(raw)==__import__("static_runtime").ARMS[name.split("-")[0]]["H"]*4+4
 (d/'weights.bin').write_bytes(raw[:-4]);c={'scale':1.,'bias':struct.unpack('<f',raw[-4:])[0],'threshold':0}
 i=s.index('if(weights.length!==');j=s.index('\nfunction boundary',i)
 s=s[:i]+"if(weights.length!==(MASK+1)*4)throw Error('float size');const a=new DataView(weights.buffer,weights.byteOffset,weights.byteLength);const w=i=>a.getFloat32(i*4,true);"+s[j:]
 p.write_text(specialize(s,name.split("-")[0]))
 (d/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n')
