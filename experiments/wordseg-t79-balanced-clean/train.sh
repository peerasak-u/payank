#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"; W="$(cd ..;pwd)"; X="$W/payank-t26-cache/train.u32"; C="$W/payank-t75-clean-broad-growth/clean-features-private.u32"
./train "$C" "$X" excluded-private.u8 18 8 0 harduniform-b18 uniform-private.f32 1 >harduniform.log &
./train "$C" "$X" excluded-private.u8 18 8 0 hardbalanced-b18 balanced-private.f32 1 >hardbalanced.log &
./train "$C" "$X" excluded-private.u8 18 8 0 softbalanced-b18 balanced-private.f32 0 >softbalanced.log &
wait
python package.py
