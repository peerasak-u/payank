#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python prepare.py
cp freeze.mjs work/
cd work
node freeze.mjs
