#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
W="$(cd ..; pwd)"; R="${PAYANK_WORKDIR:?set PAYANK_WORKDIR}"
T="$W/payank-t48-runtime-trim/packages/f32"
O="$W/payank-t41-full-margin-quantization/coordinate-full"
if [ ! -x "$O" ]; then O=$(find "$W" -path '*/payank-t41*/coordinate-full' -type f -print -quit); fi
[ -x "$O" ]
node extract.mjs >extract.log
python targets.py >targets.log
orig="$R/arena-t25-nodict-contrast/package/base/weights.bin"; packed="$T/weights.bin"
# Matched continuation control with own T25 targets and identical codebook, fixed regularization.
"$O" "$W/payank-t26-cache/train.u32" "$W/payank-t45-fold-distill/noexpert-private.f32" "$orig" "$packed" 2 1 own-control >>train.log
for a in short-2 short-6 criterion-2 criterion-6; do
 "$O" combined-private.u32 "$a-private.f32" "$orig" "$packed" 2 1 "own-$a" >>train.log
done
python package.py
