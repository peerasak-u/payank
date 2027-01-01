from pathlib import Path
import json,shutil,struct
P=Path.cwd();W=P.parent;T=W/'payank-t131-corrected-qat-dropPairs/final/zeroBase-ep2';F=W/'payank-t135-corrected-qat-distill'
for ep in [2,4,8]:
 for kind in ['float','ptq','qat']:
  d=P/'packages'/f'{kind}-ep{ep}';shutil.copytree(T,d,dirs_exist_ok=True)
  if kind=='float':
   raw=(F/f'dropPairs-ep{ep}-float-private.f32').read_bytes();assert len(raw)==(1<<18)*4+4
   (d/'weights.bin').write_bytes(raw[:-4]);cfg={'scale':1.,'bias':struct.unpack('<f',raw[-4:])[0],'threshold':-.6}
   p=d/'base/runtime.mjs';s=p.read_text();i=s.index('if(weights.length!==');j=s.index('\nfunction boundary',i)
   s=s[:i]+"if(weights.length!==(MASK+1)*4)throw Error('float size');const a=new DataView(weights.buffer,weights.byteOffset,weights.byteLength);const w=i=>a.getFloat32(i*4,true);"+s[j:];p.write_text(s)
  else:
   src=(F/f'dropPairs-ep{ep}.bin')if kind=='ptq'else(W/'payank-t131-corrected-qat-dropPairs'/f'zeroBase-ep{ep}.bin')
   cfg=json.loads(src.with_suffix('.json').read_text());assert cfg.pop('bits')==18;cfg['threshold']=-.6;shutil.copyfile(src,d/'weights.bin')
  (d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
