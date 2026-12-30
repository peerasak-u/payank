#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ -f work/data/v31.ok ]] || { python prepare.py; touch work/data/v31.ok; }
cp calibrate.mjs freeze.mjs work/
cd work
node calibrate.mjs
node freeze.mjs
