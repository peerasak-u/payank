from pathlib import Path
import shutil,json
P=Path.cwd();T=P.parent/'payank-t114-granularity-ablation/final/hardS-mix-ep0'
for f in P.glob('*-ep*.bin'):
 id=f.stem
 if id.endswith('-ep0'):continue
 d=P/'packages'/id;shutil.copytree(T,d,dirs_exist_ok=True)
 cfg=json.loads(f.with_suffix('.json').read_text());assert cfg.pop('bits')==18
 (d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n');shutil.copyfile(f,d/'weights.bin')

 from static_runtime import specialize
 r=d/"base/runtime.mjs"
 r.write_text(specialize(r.read_text(),"dropPairs"))
 s=r.read_text(); s="import{abstract}from'./abstract.mjs';\n"+s.replace("out[t]=z*model.scale+model.bias;","const av=abstract(text,t,p,sy,i);for(let j=0;j<4;j++)z+=w(h(av[j],31+j));out[t]=z*model.scale+model.bias;");r.write_text(s);shutil.copyfile(P/"abstract.mjs",d/"base/abstract.mjs")
