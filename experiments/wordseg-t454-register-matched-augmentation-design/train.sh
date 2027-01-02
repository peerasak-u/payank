#!/bin/bash
set -euo pipefail
node -e 'if(!require("./readiness-aggregate.json").pass||!require("./matched-aggregate.json").matchedClassMarkOrderAndFloat32Weights)process.exit(1)'
python - <<'PY'
import numpy as np
np.full(1<<20,np.float32(.10305485129356384),dtype='<f4').tofile('uniform-penalty-private.f32')
PY
cp ../T452-support-adaptive-qat/adaptive-qat.cpp .
g++ -O3 -std=c++17 -DWIDTH=20 adaptive-qat.cpp -o adaptive-qat
for held in A B C D; do
 for seed in 6101 7103; do
  for arm in A R; do
   ./adaptive-qat "${arm}-f${held}-s${seed}" "fold${held}-${arm}-private.u32" .01432486979788792 .06 0 16 - 0 "$seed" "fold${held}-hard-private.f32" "fold${held}-weight-private.f32" uniform-penalty-private.f32 > "${arm}-f${held}-s${seed}-private.log" &
  done
  wait
 done
done
