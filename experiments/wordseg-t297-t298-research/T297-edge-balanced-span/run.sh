#!/usr/bin/env bash
set -euo pipefail
g++ -O3 -std=c++17 -DWIDTH=20 qat-edge-spans.cpp -o student-edge-spans
./student-edge-spans empty-f0-s6101 ../rebuild/fold0-train-private.u32 .01432486979788792 .06 0 4 - 0 6101 ../T278-nested-distill-oof/outer0-soft-private.f32 ../T277-long-gradient-oof/fold0-weights-private.f32 ../T289-balanced-span-hardness/empty-spans-private.u32 >empty.log
for ep in 0 1 2 4; do for ext in bin json; do cmp empty-f0-s6101-ep$ep.$ext ../T278-nested-distill-oof/weighted-f0-s6101-ep$ep.$ext;done;done
echo 'empty span control exact all checkpoints'
pids=()
for k in 0 1 2; do for s in 6101 7103; do
 ./student-edge-spans edge-f$k-s$s ../rebuild/fold$k-train-private.u32 .01432486979788792 .06 0 4 - 0 $s ../T278-nested-distill-oof/outer$k-soft-private.f32 ../T277-long-gradient-oof/fold$k-weights-private.f32 ../T289-balanced-span-hardness/fold$k-spans-private.u32 >edge-f$k-s$s.log &
 pids+=($!)
done;done
for p in "${pids[@]}"; do wait "$p"; done
