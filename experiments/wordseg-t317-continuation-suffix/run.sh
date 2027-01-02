#!/bin/bash
set -euo pipefail
g++ -O3 -std=c++17 -DWIDTH=20 train.cpp -o student20-suffix
pids=()
for s in 6101 7103;do
 for k in 0 1 2;do
   ./student20-suffix base-f$k-s$s ../rebuild/fold$k-train-private.u32 .01432486979788792 .06 0 4 - 0 "$s" ../T274-width-oof/train$k-hard.f32 ../T316-heterogeneous-silver/repeat-f$k-private.u32 ../T316-heterogeneous-silver/new-f$k-private.u32 ../T316-heterogeneous-silver/f$k-hard.f32 >base-f$k-s$s.log & pids+=($!)
 done
 for p in "${pids[@]}"; do wait "$p";done
 pids=()
done
for s in 6101 7103;do for k in 0 1 2;do for e in 0 1 2 4;do for ext in bin json;do cmp base-f$k-s$s-ep$e.$ext ../T274-width-oof/b20-f$k-s$s-ep$e.$ext;done;done;done;done
echo 'All 48 original checkpoint files identical'
