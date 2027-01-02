#!/bin/bash
set -euo pipefail
[[ $(sha256sum DESIGN.md | cut -d" " -f1) == 06fa1d38b2d877b8150a3f290f9b52078494f36608062d875df9a0b8ceec46b9 ]]
node test.mjs
# prepare-speed.mjs already run separately once.
python pack-synthetic.py
node wire.mjs
node speed-synthetic.mjs
