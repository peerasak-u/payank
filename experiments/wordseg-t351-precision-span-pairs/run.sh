#!/bin/bash
set -euo pipefail
g++ -O3 -std=c++17 -DWIDTH=20 qat-pairs.cpp -o student-pairs
./student-pairs unpaired-f0-s6101 ../rebuild/fold0-train-private.u32 .01432486979788792 .06 0 4 - 0 6101 ../T278-nested-distill-oof/outer0-soft-private.f32 ../T277-long-gradient-oof/fold0-weights-private.f32 ../T289-balanced-span-hardness/fold0-spans-private.u32 fold0-unpaired-private.u32 >unpaired.log
for ep in 0 1 2 4; do for ext in bin json; do cmp unpaired-f0-s6101-ep$ep.$ext ../T346-word-span-probability/word-f0-s6101-ep$ep.$ext;done;done
echo 'unpaired control exact T346 all checkpoints'
pids=()
for k in 0 1 2; do for s in 6101 7103; do
 ./student-pairs paired-f$k-s$s ../rebuild/fold$k-train-private.u32 .01432486979788792 .06 0 4 - 0 $s ../T278-nested-distill-oof/outer$k-soft-private.f32 ../T277-long-gradient-oof/fold$k-weights-private.f32 ../T289-balanced-span-hardness/fold$k-spans-private.u32 fold$k-negative-private.u32 >paired-f$k-s$s.log &
 pids+=($!)
done;done
for p in "${pids[@]}"; do wait "$p"; done
