#!/bin/bash
set -euo pipefail
pids=()
for k in 0 1 2; do for h in 0 1; do
 ../T278-nested-distill-oof/teacher fit$k-$h fit$k-$h-private.u32 .01432486979788792 0 0 2 - 0 6101 >fit$k-$h.log &
 pids+=($!)
done;done
for p in "${pids[@]}"; do wait "$p"; done
