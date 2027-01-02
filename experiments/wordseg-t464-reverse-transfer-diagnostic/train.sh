#!/bin/bash
set -euo pipefail
node -e 'if(!require("./readiness-aggregate.json").pass||!require("./matched-aggregate.json").matchedClassOrderAndFloat32Weights)process.exit(1)'
python - <<'PY'
import numpy as np
np.full(1<<20,np.float32(.10305485129356384),dtype='<f4').tofile('uniform-penalty-private.f32')
PY
cp ../T452-support-adaptive-qat/adaptive-qat.cpp .
grep -F 'const float y=soft[i];const uint32_t*f=r+2;' adaptive-qat.cpp >/dev/null
g++ -O3 -std=c++17 -DWIDTH=20 adaptive-qat.cpp -o adaptive-qat
for held in 0 1 2; do
 for seed in 6101 7103; do
  pids=()
  for arm in D A R; do
   matrix="fold${held}-${arm}-private.u32"; labels="fold${held}-hard-private.f32"; weights="fold${held}-weight-private.f32"
   if [[ $arm == D ]]; then matrix="../T446-capacity-ceiling/fold${held}-matrix-private.u32"; labels="../T446-capacity-ceiling/fold${held}-hard-private.f32"; weights="../T446-capacity-ceiling/fold${held}-weight-private.f32"; fi
   ./adaptive-qat "${arm}-f${held}-s${seed}" "$matrix" .01432486979788792 .06 0 16 - 0 "$seed" "$labels" "$weights" uniform-penalty-private.f32 > "${arm}-f${held}-s${seed}-private.log" & pids+=("$!")
  done
  for pid in "${pids[@]}"; do wait "$pid"; done
 done
done
