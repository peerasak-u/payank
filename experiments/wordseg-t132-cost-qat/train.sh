#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X=../payank-t114-granularity-ablation/trusted-features-private.u32
[[ "$(sha256sum "$X" | cut -d' ' -f1)" == b223fb46d08a42a0a385eee9da240eea3354f2d436c1264d3768173d50c68b06 ]]
g++ -O3 -std=c++17 qat.cpp -o qat
./qat zeroBase "$X" 0.01432486979788792 0 0 8 - 0 1 1 > zeroBase.log & a=$!
./qat neg120 "$X" 0.01432486979788792 0 0 8 - 0 1.2 1 > neg120.log & b=$!
./qat pos120 "$X" 0.01432486979788792 0 0 8 - 0 1 1.2 > pos120.log & c=$!
wait "$a"; wait "$b"; wait "$c"
