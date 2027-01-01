#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
for k in 0 1 2; do
 ./teacher fold${k} fold${k}-train-private.u32 .01432486979788792 0 0 2 - 0 6101 >fold${k}.log &
done
wait
