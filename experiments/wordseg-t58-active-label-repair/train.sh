#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"; W="$(cd ..;pwd)"; R="${PAYANK_WORKDIR:?set PAYANK_WORKDIR}"; T="$W/payank-t55-mixed-teacher/packages/web-trim"; O="$W/payank-t41-full-margin/coordinate-full"; orig="$R/arena-t25-nodict-contrast/package/base/weights.bin"; packed="$T/weights.bin"; feat="$W/payank-t26-cache/train.u32"
python targets.py >targets.log
for a in active-3 active-10 random-3 random-10 all-3 all-10; do
 "$O" "$feat" "$a-private.f32" "$orig" "$packed" 2 0 "$a" >>train.log
done
python - <<'PY'
import pathlib,shutil,json
P=pathlib.Path.cwd();T=P.parent/'payank-t55-mixed-teacher/packages/web-trim';cfg=json.loads((T/'result.json').read_text())
for f in P.glob('*-ep*.bin'):
 d=P/'packages'/f.stem;shutil.copytree(T,d,dirs_exist_ok=True);shutil.copyfile(f,d/'weights.bin');c={**cfg,'bias':cfg['bias']+float(f.with_suffix('.bias').read_text())*cfg['scale']};(d/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n')
PY
