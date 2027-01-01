#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
for a in p000 p025 p050 p100 p025rep; do
 (cd arms/$a && ../../train features-private.u32 18 8 train >float.log)
done
python float-package.py
node evaluate.mjs float >float-fit.log
python prepare.py
for a in p000 p025 p050 p100 p025rep; do
 (cd arms/$a
 for mode in teacher mix; do
  ../../coordinate features-private.u32 b18-$mode-private.f32 b18-start-original.bin b18-start.bin 2 .1 student-$mode 18 >>coordinate.log
 done)
done
python student-package.py
node evaluate.mjs student >student-fit.log
python aggregate.py
