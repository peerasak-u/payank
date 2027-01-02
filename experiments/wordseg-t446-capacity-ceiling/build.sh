#!/bin/bash
set -euo pipefail
python - <<'PY'
from pathlib import Path
s=Path('../T342-seed-soup/runtime-rounded/runtime.mjs').read_text()
a='function Q(e,t){';b='let t=n.boundary(l.text),a=0;'
assert s.count(a)==1 and s.count(b)==1
Path('runtime-adapter.mjs').write_text(s.replace(a,'function Q(e,t,expert){').replace(b,b+'if(expert)t=expert(t,l.start,l.text);'))
PY
cp ../T342-seed-soup/runtime-rounded/abbr-model.br .
g++ -O3 -std=c++17 -ffp-contract=off float-teacher.cpp -o float-teacher
g++ -O3 -std=c++17 -DWIDTH=20 native-qat16.cpp -o native-qat16
