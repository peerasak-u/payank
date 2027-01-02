#!/bin/bash
set -euo pipefail
for k in 0 1 2;do
 read -r n margin < <(python -c "import json;r=json.load(open('prepare-aggregate.json'))[$k];print(r['oldN'],r['margin'])")
 pids=()
 for s in 6101 7103;do for a in repeat new;do
 ./student20-ordinal $a-f$k-s$s ../T338-natural-train-extended/$a-f$k-private.u32 .01432486979788792 .06 0 4 - 0 $s ../T341-combined-natural-nested/f$k-soft.f32 ../T341-combined-natural-nested/f$k-weights.f32 $n $margin >$a-f$k-s$s.log &
 pids+=($!)
 done;done
 for p in "${pids[@]}";do wait "$p";done
done
