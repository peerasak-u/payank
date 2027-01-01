#!/usr/bin/env bash
set -euo pipefail
node spans-full.mjs
g++ -O3 -std=c++17 -DWIDTH=20 qat-spans.cpp -o student-spans
M=../rebuild/trusted-features-private.u32; T=../rebuild/crossfit-targets-private.f32; W=../T280-weighted-full/weights-private.f32
./student-spans empty-s6101 "$M" .01432486979788792 .06 0 4 - 0 6101 "$T" "$W" empty-spans-private.u32 >empty.log
for ep in 0 1 2 4; do for ext in bin json; do cmp empty-s6101-ep$ep.$ext ../T280-weighted-full/weighted-s6101-ep$ep.$ext;done;done
echo 'empty span control exact T280 checkpoints'
pids=()
for s in 6101 7103; do ./student-spans full-s$s "$M" .01432486979788792 .06 0 4 - 0 $s "$T" "$W" full-spans-private.u32 >full-s$s.log & pids+=($!);done
for p in "${pids[@]}"; do wait "$p";done
