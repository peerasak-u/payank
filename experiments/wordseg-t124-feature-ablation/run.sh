#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
g++ -std=c++17 -O3 teacher.cpp -o teacher
g++ -std=c++17 -O3 coordinate.cpp -o coordinate
python occupancy.py
bash run-teacher.sh
node parity.mjs teacher
bash run-student.sh
node parity.mjs student
python pack.py
node verify-pack.mjs
python trim.py
python budget.py
node parity.mjs budget
node parity.mjs budget dropPairs-teacher-ep0
