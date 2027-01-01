#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
python package.py
node evaluate.mjs fit >fit-extended.log 2>&1
node evaluate.mjs held >held-extended.log 2>&1
python freeze-final.py >release.log
node verify-final.mjs >verify.log
python official.py >official.log
