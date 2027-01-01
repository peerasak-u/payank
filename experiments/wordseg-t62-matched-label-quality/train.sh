#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"; W="$(cd ..;pwd)"; X="$W/payank-t26-cache/train.u32"
for bits in 16 18 20; do
 ./train clean-features-private.u32 "$X" excluded-private.u8 "$bits" 8 0 clean-b"$bits" >clean-b"$bits".log &
 ./train weak-features-private.u32 "$X" excluded-private.u8 "$bits" 8 0 weak-b"$bits" >weak-b"$bits".log &
 wait
done
python package.py
