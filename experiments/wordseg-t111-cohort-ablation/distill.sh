#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
for arm in control t88-1 t88-2 t92-1 t92-2 t98-1 t98-2 t99-1 t99-2; do
 (cd "$arm"; python ../prepare.py >prepare.log
 for m in teacher mix; do ../coordinate clean-features-private.u32 "b18-$m-private.f32" b18-start-original.bin b18-start.bin 2 .1 "clean-b18-$m" 18 >>distill.log; done)&
 while [ "$(jobs -pr | wc -l)" -ge 3 ]; do wait -n; done
done
wait
python package.py student
node evaluate.mjs student >student-fit.log
