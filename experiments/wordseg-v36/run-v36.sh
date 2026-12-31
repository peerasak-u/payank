#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ -f work/data/v36.ok ]] || { python prepare.py; touch work/data/v36.ok; }
cp calibrate.mjs freeze.mjs work/
cd work
node calibrate.mjs
node freeze.mjs
