#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python calibrate.py
for mode in count rows sqrtcount sqrtrows uniform; do
 ./coordinate ../payank-t75-clean-broad-growth/clean-features-private.u32 "$mode-mix-private.f32" "$mode-start-original.bin" "$mode-start.bin" 2 .1 "clean-b18-$mode" 18 >>train.log
done
python package.py
node evaluate.mjs fit >fit.log
