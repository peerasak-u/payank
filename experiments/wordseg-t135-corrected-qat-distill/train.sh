#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
X=../payank-t122-active-distill/trusted-features-private.u32
[[ "$(sha256sum "$X" | cut -d' ' -f1)" == c154a90d9afd7fe293b4bb008b320442f6a437ee16cf17fcb204d0cfad90e8e5 ]]
g++ -O3 -std=c++17 teacher.cpp -o teacher
./teacher "$X" 18 8 dropPairs 1 2147483647 > teacher.log
python - <<'PY'
import hashlib,json,pathlib
p=pathlib.Path('dropPairs-ep8-float-private.f32')
pathlib.Path('teacher-pin.json').write_text(json.dumps({'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'scope':'fixed ep8 train-only raw float teacher prior to fit threshold selection'},indent=2)+'\n')
PY
python teacher-package.py
node teacher-evaluate.mjs teacher > teacher-fit.log
python targets.py
g++ -O3 -std=c++17 qat.cpp -o qat
./qat distill "$X" 0.01432486979788792 0 0 8 - 0 soft-targets-private.f32 > distill.log
