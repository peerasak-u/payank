#!/bin/bash
set -euo pipefail
python -c 'import json; assert json.load(open("readiness-aggregate.json"))["pass"]'
for k in 0 1 2; do
 for s in 6101 7103; do
  tr=fold${k}-matrix-private.u32; y=fold${k}-hard-private.f32; w=fold${k}-weight-private.f32
  ./native-qat16 C-f${k}-s${s} "$tr" .01432486979788792 .06 0 16 - 0 "$s" "$y" "$w" > C-f${k}-s${s}-private.log &
  c=$!
  ./float-teacher F-f${k}-s${s} "$tr" "$y" "$w" "$s" 0 > F-f${k}-s${s}-private.log &
  f=$!
  ./float-teacher P-f${k}-s${s} "$tr" "$y" "$w" "$s" 1 > P-f${k}-s${s}-private.log &
  p=$!
  wait "$c"; wait "$f"; wait "$p"
 done
done
