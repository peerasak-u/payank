from pathlib import Path
import json, shutil, hashlib
P=Path(__file__).resolve().parent
src=P.parent/'payank-t131-corrected-qat-dropPairs/trimmed/zeroSparse-ep2'
d=P/'package'
if d.exists():shutil.rmtree(d)
shutil.copytree(src,d)
runtime=d/'runtime.mjs'
s=runtime.read_text()
needle="let a=0;for(let i=1;i<z.length;i++)if(z[i]>cfg.threshold){out.push(q.text.slice(a,i));a=i}"
assert s.count(needle)==1
s="import{decode}from'./decoder.mjs';\n"+s.replace(needle,"let a=0;for(const i of decode(z,cfg.threshold,cfg.length)){out.push(q.text.slice(a,i));a=i}")
runtime.write_text(s)
# Copy implementation without explanatory comments; no altered dependencies.
(d/'decoder.mjs').write_text('\n'.join(l for l in (P/'decoder.mjs').read_text().splitlines() if not l.startswith('//'))+'\n')
cfg=json.loads((d/'result.json').read_text());cfg['length']=json.loads((P/'train-aggregate.json').read_text())['weights']
(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
files={str(x.relative_to(d)):hashlib.sha256(x.read_bytes()).hexdigest()for x in sorted(d.rglob('*'))if x.is_file()}
size=sum((d/f).stat().st_size for f in files)
assert size<=60219,size
(P/'package-aggregate.json').write_text(json.dumps({'bytes':size,'files':files},indent=2)+'\n')
print('bytes',size)
