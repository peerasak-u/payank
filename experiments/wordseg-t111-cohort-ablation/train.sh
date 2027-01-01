#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
for arm in control t88-1 t88-2 t92-1 t92-2 t98-1 t98-2 t99-1 t99-2; do
 (cd "$arm"; ../train clean-features-private.u32 18 8 expanded-b18 >train.log)&
 while [ "$(jobs -pr | wc -l)" -ge 3 ]; do wait -n; done
done
wait
python package.py float
node evaluate.mjs float >float-fit.log
