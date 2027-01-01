#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"; W="$(cd ..;pwd)"; X="$W/payank-t66-quality-ablation/expanded/clean-features-private.u32"
for bits in 16 18 20; do
 for mode in teacher mix; do
  ./coordinate "$X" "b$bits-$mode-private.f32" "b$bits-start-original.bin" "b$bits-start.bin" 2 .1 "clean-b$bits-$mode" "$bits" >>train.log
 done
done
python package.py
