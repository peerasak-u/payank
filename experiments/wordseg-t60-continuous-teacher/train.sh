#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")";W="$(cd ..;pwd)";R="${PAYANK_WORKDIR:?set PAYANK_WORKDIR}"; T="$W/payank-t57-numeric-structure/packages/file-combo"; O="$W/payank-t41-full-margin/coordinate-full";orig="$R/arena-t25-nodict-contrast/package/base/weights.bin";packed="$T/weights.bin"
python targets.py >targets.log
for w in 3 10; do
 # Matched direct 2-bit control on the same full objective.
 "$O" combined-private.u32 "mix-$w-private.f32" "$orig" "$packed" 2 0 "direct-$w" >>train.log
 ./continuous combined-private.u32 "mix-$w-private.f32" "$packed" 1 "float-$w" >>teacher.log
 for e in 3 6; do
  "$O" combined-private.u32 "float-$w-ep$e-teacher-private.f32" "$orig" "$packed" 2 0 "distill-$w-t$e" >>train.log
 done
done
python - <<'PY'
import pathlib,shutil,json
P=pathlib.Path.cwd();T=P.parent/'payank-t57-numeric-structure/packages/file-combo';cfg=json.loads((T/'result.json').read_text())
for f in P.glob('*-ep*.bin'):
 d=P/'packages'/f.stem;shutil.copytree(T,d,dirs_exist_ok=True);shutil.copyfile(f,d/'weights.bin');c={**cfg,'bias':cfg['bias']+float(f.with_suffix('.bias').read_text())*cfg['scale']};(d/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n')
PY
