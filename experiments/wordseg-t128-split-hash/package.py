import pathlib,json,shutil
from static_runtime import specialize
P=pathlib.Path.cwd();T=P.parent/'payank-t102-diverse-distill/final/clean-b18-teacher-ep0'
for f in P.glob('*-*-ep*.bin'):
 variant=f.stem.split('-')[0];d=P/'packages'/f.stem;shutil.copytree(T,d,dirs_exist_ok=True)
 cfg=json.loads((P/f'{variant}-base.json').read_text());cfg.pop('bits');cfg['bias']+=float(f.with_suffix('.bias').read_text())*cfg['scale'];(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n');shutil.copyfile(f,d/'weights.bin');p=d/'base/runtime.mjs';p.write_text(specialize(p.read_text(),variant))
