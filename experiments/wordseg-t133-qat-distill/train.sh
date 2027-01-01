#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X=../payank-t114-granularity-ablation/trusted-features-private.u32
python targets.py
g++ -O3 -std=c++17 qat.cpp -o qat
./qat distill "$X" 0.01432486979788792 0 0 8 - 0 soft-targets-private.f32 > distill.log
