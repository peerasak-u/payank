#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")";W="$(cd ..;pwd)";X="$W/payank-t26-cache/train.u32"
python make-train.py
node extract.mjs
for bits in 16 18 20; do ./train clean-features-private.u32 "$X" excluded-private.u8 "$bits" 8 0 expanded-b"$bits" >expanded-b"$bits".log & done
wait
python package.py
