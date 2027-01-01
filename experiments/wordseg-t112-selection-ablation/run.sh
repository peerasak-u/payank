#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
node extract-pool.mjs
python match.py
python shape-audit.py
g++ -O3 -std=c++17 train.cpp -o train
g++ -O3 -std=c++17 coordinate.cpp -o coordinate
pids=()
for arm in disagreement rarity; do
 ./train "$arm-features-private.u32" 18 8 "$arm-b18" >"$arm.log" &
 pids+=("$!")
done
for p in "${pids[@]}"; do wait "$p"; done
python package.py
node eval-teacher.mjs teacher >teacher-fit.log
bash train-students.sh
python summarize.py
