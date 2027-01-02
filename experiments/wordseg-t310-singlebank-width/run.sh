#!/bin/bash
set -euo pipefail
for w in 20 21 22; do g++ -O3 -std=c++17 -DWIDTH=$w train.cpp -o "student$w";done
./student20 unity ../rebuild/fold0-train-private.u32 .01432486979788792 .06 0 4 - 0 6101 ../T274-width-oof/train0-hard.f32 >unity.log
for e in 0 1 2 4; do for ext in bin json; do cmp "unity-ep$e.$ext" "../T274-width-oof/b20-f0-s6101-ep$e.$ext";done;done
echo 'Unity exact'
for w in 21 22;do
 for s in 6101 7103;do
  pids=()
  for k in 0 1 2;do
    ./student$w b$w-f$k-s$s fold$k-wide-train-private.u32 .01432486979788792 .06 0 4 - 0 $s ../T274-width-oof/train$k-hard.f32 >b$w-f$k-s$s.log & pids+=($!)
  done
  for p in "${pids[@]}";do wait "$p";done
 done
done
