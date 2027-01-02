#!/bin/bash
set -euo pipefail
for k in 0 1 2; do
 p=cert-f$k
 for seed in 6101 7103; do
  jobs=()
  ./native-qat noadd-f$k-s$seed "$p-noadd-matrix-private.u32" .01432486979788792 .06 0 4 - 0 "$seed" "$p-noadd-target-private.f32" "$p-noadd-weight-private.f32" > "noadd-f$k-s$seed.log" & jobs+=($!)
  ./native-qat old-f$k-s$seed "$p-matrix-private.u32" .01432486979788792 .06 0 4 - 0 "$seed" "$p-old-target-private.f32" "$p-shared-weight-private.f32" > "old-f$k-s$seed.log" & jobs+=($!)
  ./native-qat corrected-f$k-s$seed "$p-matrix-private.u32" .01432486979788792 .06 0 4 - 0 "$seed" "$p-corrected-target-private.f32" "$p-shared-weight-private.f32" > "corrected-f$k-s$seed.log" & jobs+=($!)
  ./native-qat mass-f$k-s$seed "$p-matrix-private.u32" .01432486979788792 .06 0 4 - 0 "$seed" "$p-corrected-target-private.f32" "$p-mass-weight-private.f32" > "mass-f$k-s$seed.log" & jobs+=($!)
  for j in "${jobs[@]}"; do wait "$j"; done
  echo "completed outer excluded $k seed $seed all four certificate arms"
 done
done
