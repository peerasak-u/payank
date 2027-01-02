#!/bin/bash
set -euo pipefail
python verify.py
g++ -O3 -std=c++17 -DWIDTH=20 qat-pairs.cpp -o student-pairs
./student-pairs empty-f0-s6101 ../T338-natural-train-extended/new-f0-private.u32 .01432486979788792 .06 0 4 - 0 6101 ../T341-combined-natural-nested/f0-soft.f32 ../T341-combined-natural-nested/f0-weights.f32 ../T289-balanced-span-hardness/empty-spans-private.u32 ../T289-balanced-span-hardness/empty-spans-private.u32 >empty.log
for ep in 0 1 2 4; do for ext in bin json; do cmp empty-f0-s6101-ep$ep.$ext ../T341-combined-natural-nested/new-f0-s6101-ep$ep.$ext;done;done
echo 'empty auxiliary exact T341'
pids=()
for k in 0 1 2; do for s in 6101 7103; do
 ./student-pairs combined-f$k-s$s ../T338-natural-train-extended/new-f$k-private.u32 .01432486979788792 .06 0 4 - 0 $s ../T341-combined-natural-nested/f$k-soft.f32 ../T341-combined-natural-nested/f$k-weights.f32 ../T289-balanced-span-hardness/fold$k-spans-private.u32 ../T351-precision-span-pairs/fold$k-negative-private.u32 >combined-f$k-s$s.log &
 pids+=($!)
done;done
for p in "${pids[@]}"; do wait "$p"; done
