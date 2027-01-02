#!/bin/bash
set -euo pipefail
python prepare.py
../T278-nested-distill-oof/student20-weighted b20-6101 train-private.u32 .01432486979788792 .06 0 4 - 0 6101 soft-private.f32 weights-private.f32 > fit.log
python pack.py
