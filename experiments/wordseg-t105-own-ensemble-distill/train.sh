#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X="../payank-t101-diverse-growth/clean-features-private.u32"
g++ -O3 -std=c++17 coordinate.cpp -o coordinate
python prepare.py > prepare.log
for variant in uniform latest; do
 for mode in teacher mix; do
  ./coordinate "$X" "$variant-$mode-private.f32" "$variant-start-original.bin" "$variant-start.bin" 2 .1 "$variant-$mode" 18 >>train.log
 done
done
python package.py
node evaluate.mjs >fit.log
