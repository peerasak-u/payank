#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ -f work/data/v29.ok ]] || { python prepare.py; touch work/data/v29.ok; }
cp calibrate.mjs freeze.mjs work/
cd work
node --check hybrid-v3/q4.mjs
node calibrate.mjs
node freeze.mjs
