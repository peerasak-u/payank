#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ -f work/models/dilated-parity.json ]] || { echo "small model not ready"; exit 1; }
python assemble.py
cp calibrate.mjs freeze.mjs hybrid/
cd hybrid
node calibrate.mjs
node freeze.mjs
