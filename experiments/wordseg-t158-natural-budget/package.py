from pathlib import Path
import json,shutil
p=Path.cwd();t=p.parent/'payank-t131-corrected-qat-dropPairs/final/zeroSparse-ep2'
arms=[]
for f in sorted(p.glob('*-ep2.bin')):
 d=p/'final'/f.stem;shutil.copytree(t,d,dirs_exist_ok=True)
 c=json.loads(f.with_suffix('.json').read_text());assert c.pop('bits')==18;c['threshold']=-.3
 (d/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n');shutil.copyfile(f,d/'weights.bin');arms.append({'id':f.stem})
assert len(arms)==6
(p/'fit-before-pack.json').write_text(json.dumps({'arms':arms}))
