#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"; P="$PWD"; W="$(cd ..;pwd)"; R="${PAYANK_WORKDIR:?set PAYANK_WORKDIR}"; export T48_PACKAGE="$W/payank-t55-mixed-teacher/packages/web";export PAYANK_FEATURE_CACHE="$W/payank-t26-cache"
O="$W/payank-t41-full-margin/coordinate-full"; orig="$R/arena-t25-nodict-contrast/package/base/weights.bin"; packed="$T48_PACKAGE/weights.bin"
mkdir -p packages
# Fit independent sets only; same packed anchors, disjoint own labels vs combined.
for g in synthetic real combined; do
 cd "$P/$g"; cp "$P/extract.mjs" "$P/local-targets.py" .
 node extract.mjs >extract.log
 # Combined input is old train cache plus fresh features; no benchmark rows or test features.
 cat "$PAYANK_FEATURE_CACHE/train.u32" own-features-private.u32 >combined-private.u32
 python local-targets.py >targets.log
 for a in criterion-3 criterion-10; do
  "$O" combined-private.u32 "local-$a-private.f32" "$orig" "$packed" 2 0 "$g-$a" >>train.log
 done
 python - "$P" <<'PY'
import pathlib,shutil,json,sys,os
P=pathlib.Path(sys.argv[1]);D=pathlib.Path.cwd();T=pathlib.Path(os.environ['T48_PACKAGE']);cfg=json.loads((T/'result.json').read_text())
for f in D.glob('*-ep*.bin'):
 d=P/'packages'/f.stem;shutil.copytree(T,d,dirs_exist_ok=True);shutil.copyfile(f,d/'weights.bin');c={**cfg,'bias':cfg['bias']+float(f.with_suffix('.bias').read_text())*cfg['scale']};(d/'result.json').write_text(json.dumps(c,separators=(',',':'))+'\n')
PY
done
