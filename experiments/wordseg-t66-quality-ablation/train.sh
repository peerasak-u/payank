#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")";P="$PWD";W="$(cd ..;pwd)";X="$W/payank-t26-cache/train.u32"
for g in maskonly quality expanded; do
 cd "$P/$g";node "$P/extract.mjs" >extract.log
 for bits in 16 18 20; do "$P/train" clean-features-private.u32 "$X" "$P/excluded-private.u8" "$bits" 8 0 "$g-b$bits" >train-b"$bits".log & done
 wait
done
cd "$P"
python - <<'PY'
import pathlib,json,shutil,struct
P=pathlib.Path.cwd();T=P.parent/'payank-t57-numeric-structure/packages/file-combo'
for g in ['maskonly','quality','expanded']:
 for f in (P/g).glob('*-ep*.bin'):
  cfg=json.loads(f.with_suffix('.json').read_text());bits=cfg.pop('bits')
  for fmt in ['packed','float'] if bits<=18 else ['packed']:
   d=P/'packages'/(f.stem+'-'+fmt);shutil.copytree(T,d,dirs_exist_ok=True);p=d/'base/runtime.mjs';s=p.read_text().replace('const MASK=(1<<20)-1;',f'const MASK=(1<<{bits})-1;');c=cfg.copy()
   if fmt=='packed':shutil.copyfile(f,d/'weights.bin')
   else:
    raw=(f.parent/(f.stem+'-float-private.f32')).read_bytes();(d/'weights.bin').write_bytes(raw[:-4]);c['scale']=1.;c['bias']=struct.unpack('<f',raw[-4:])[0];i=s.index('if(weights.length!==');j=s.index('\nfunction boundary',i);s=s[:i]+"if(weights.length!==(MASK+1)*4)throw Error('float size');const a=new DataView(weights.buffer,weights.byteOffset,weights.byteLength);const w=i=>a.getFloat32(i*4,true);"+s[j:]
   p.write_text(s);(d/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n')
PY
