#!/bin/bash
set -euo pipefail
g++ -O3 -std=c++17 -DWIDTH=20 -DROW=43 -DACTIVE=31 train.cpp -o student31
g++ -O3 -std=c++17 -DWIDTH=20 -DROW=53 -DACTIVE=51 train.cpp -o student51
./student31 unity ../rebuild/fold0-train-private.u32 .01432486979788792 .06 0 4 - 0 6101 ../T274-width-oof/train0-hard.f32 >unity.log
for e in 0 1 2 4; do for ext in bin json; do cmp "unity-ep$e.$ext" "../T274-width-oof/b20-f0-s6101-ep$e.$ext";done;done
echo 'Unity exact'
for arm in add replace; do
 if [ "$arm" = add ]; then active=51; else active=31; fi
 for s in 6101 7103;do
  pids=()
  for k in 0 1 2;do
    ./student$active "$arm-f$k-s$s" "$arm-f$k-private.u32" .01432486979788792 .06 0 4 - 0 $s ../T274-width-oof/train$k-hard.f32 >"$arm-f$k-s$s.log" & pids+=($!)
  done
  for p in "${pids[@]}";do wait "$p";done
 done
done
