#!/bin/bash
set -euo pipefail
node -e 'if(!require("./readiness-aggregate.json").pass)process.exit(1);if(require("./replay-receipt.json").exactOriginalTeacherCheckpointFiles!==36)process.exit(1);if(require("./math-aggregate.json").gradientMax>=1e-6)process.exit(1)'
pids=()
for j in 0 1 2; do for arm in independent joint;do
 ./teacher "$arm-s$j" "$arm" "source$j-runs-private.u32" > "$arm-s$j-private.log" & pids+=("$!")
done;done
for p in "${pids[@]}"; do wait "$p";done
python - <<'PY'
import json,pathlib
rows=[]
for j in range(3):
 a=[json.loads(x) for x in pathlib.Path(f'independent-s{j}-private.log').read_text().splitlines()]
 b=[json.loads(x) for x in pathlib.Path(f'joint-s{j}-private.log').read_text().splitlines()]
 assert len(a)==len(b)==2
 for x,y in zip(a,b):
  for k in ('epoch','runs','known','featureOccurrences','weightUpdates'):assert x[k]==y[k],(j,k)
 assert pathlib.Path(f'independent-s{j}-ep0.bin').read_bytes()==pathlib.Path(f'joint-s{j}-ep0.bin').read_bytes()
 assert pathlib.Path(f'independent-s{j}-ep2.bin').read_bytes()!=pathlib.Path(f'joint-s{j}-ep2.bin').read_bytes()
 rows.append({'source':j,'independent':a,'joint':b,'sameInitialWeights':True,'differentFinalWeights':True})
json.dump({'matched':True,'tablesPerArm':4,'tableBits':18,'codeBits':2,'paddedCheckpointBytes':262148,'runs':rows},open('train-aggregate.json','w'),indent=2)
PY
