#!/bin/bash
set -euo pipefail
python - <<'PY'
import numpy as np
for k in range(3):
 m=np.memmap(f'../T278-nested-distill-oof/inner{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 np.array(m[:,0],dtype='<f4').tofile(f'inner{k}-hard-private.f32')
PY
pids=()
for k in 0 1 2; do
 ../T278-nested-distill-oof/student20 inner$k ../T278-nested-distill-oof/inner$k-private.u32 .01432486979788792 .06 0 4 - 0 6101 inner$k-hard-private.f32 >inner$k.log &
 pids+=($!)
done
for p in "${pids[@]}"; do wait "$p"; done
