#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python prepare.py >prepare.log
for bits in 16 18; do
 for w in .08 .25; do
  n=$(python -c 'import sys;print(f"{float(sys.argv[1]):g}")' "$w")
  ./coordinate combined-private.u32 "b$bits-raw$n-private.f32" "b$bits-start-original.bin" "b$bits-start.bin" 2 .1 "soft-b$bits-r$n" "$bits" >>train.log
 done
done
python - <<'PY'
import pathlib,json,re,shutil
P=pathlib.Path.cwd();T=P.parent/'payank-t57-numeric-structure/packages/file-combo'
for f in P.glob('soft-b*-ep*.bin'):
 bits=int(re.search(r'-b(\d+)-',f.stem).group(1));d=P/'packages'/f.stem;shutil.copytree(T,d,dirs_exist_ok=True);p=d/'base/runtime.mjs';p.write_text(p.read_text().replace('const MASK=(1<<20)-1;',f'const MASK=(1<<{bits})-1;'));cfg=json.loads((P/f'b{bits}-cfg.json').read_text());cfg.pop('bits');cfg['bias']+=float(f.with_suffix('.bias').read_text())*cfg['scale'];(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n');shutil.copyfile(f,d/'weights.bin')
PY
