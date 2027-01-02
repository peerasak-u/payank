#!/bin/bash
set -euo pipefail
python - <<'PY'
import numpy as np
np.full(1<<20,np.float32(.10305485129356384),dtype='<f4').tofile('uniform-penalty-private.f32')
PY
cp ../T452-support-adaptive-qat/adaptive-qat.cpp .
g++ -O3 -std=c++17 -DWIDTH=20 adaptive-qat.cpp -o adaptive-qat
./adaptive-qat A-s6101 fit-matrix-private.u32 .01432486979788792 .06 0 16 - 0 6101 fit-hard-private.f32 fit-weight-private.f32 uniform-penalty-private.f32 >fit-private.log
