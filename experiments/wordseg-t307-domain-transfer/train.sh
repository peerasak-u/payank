#!/bin/bash
set -euo pipefail
for d in wiki tatoeba chat; do
 for k in 0 1 2; do
 pids=()
 for a in excluded matched; do
 for s in 6101 7103; do
 f=$d-f$k-$a
 ../T278-nested-distill-oof/student20 "$f-s$s" "$f.u32" .01432486979788792 .06 0 4 - 0 "$s" "$f.f32" >"$f-s$s.log" &
 pids+=($!)
 done
 done
 for p in "${pids[@]}"; do wait "$p"; done
 echo "$d $k trained"
 done
done
