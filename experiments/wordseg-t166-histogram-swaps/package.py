from pathlib import Path
import json,shutil
p=Path.cwd();t=p.parent/'payank-t131-corrected-qat-dropPairs/final/zeroBase-ep2';a=[]
for f in sorted(p.glob('*-swaps*.bin')):
 d=p/'final'/f.stem;shutil.copytree(t,d,dirs_exist_ok=True);shutil.copyfile(f,d/'weights.bin');a.append({'id':f.stem})
assert len(a)==4
(p/'fit-before-pack.json').write_text(json.dumps({'arms':a}))
