import pathlib,json,shutil,struct,sys
P=pathlib.Path.cwd();T=P/'../payank-t57-numeric-structure/packages/file-combo';kind=sys.argv[1]
for a in ['control','t88-1','t88-2','t92-1','t92-2','t98-1','t98-2','t99-1','t99-2']:
 A=P/a
 if kind=='float':
  for ep in [2,4,8]:
   f=A/f'expanded-b18-ep{ep}-float-private.f32';raw=f.read_bytes();assert len(raw)==(1<<18)*4+4
   d=P/'float-packages'/f'{a}-ep{ep}';shutil.copytree(T,d,dirs_exist_ok=True);p=d/'base/runtime.mjs';s=p.read_text().replace('const MASK=(1<<20)-1;','const MASK=(1<<18)-1;')
   i=s.index('if(weights.length!==');j=s.index('\nfunction boundary',i);s=s[:i]+"if(weights.length!==(MASK+1)*4)throw Error('float size');const a=new DataView(weights.buffer,weights.byteOffset,weights.byteLength);const w=i=>a.getFloat32(i*4,true);"+s[j:];p.write_text(s)
   (d/'weights.bin').write_bytes(raw[:-4]);(d/'result.json').write_text(json.dumps({'scale':1.,'bias':struct.unpack('<f',raw[-4:])[0],'threshold':0},separators=(',',':'))+'\n')
 else:
  for m in ['teacher','mix']:
   for ep in [0,1,2,4]:
    f=A/f'clean-b18-{m}-ep{ep}.bin';d=P/'student-packages'/f'{a}-{m}-ep{ep}';shutil.copytree(T,d,dirs_exist_ok=True);p=d/'base/runtime.mjs';p.write_text(p.read_text().replace('const MASK=(1<<20)-1;','const MASK=(1<<18)-1;'))
    c=json.load(open(A/'b18-base.json'));c.pop('bits');c['bias']+=float(f.with_suffix('.bias').read_text())*c['scale'];(d/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n');shutil.copyfile(f,d/'weights.bin')
