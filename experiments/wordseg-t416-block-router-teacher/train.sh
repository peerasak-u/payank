#!/bin/bash
set -euo pipefail
node -e 'if(!require("./readiness-aggregate.json").pass||!require("./router-math-aggregate.json").pass||require("./math-aggregate.json").gradientMax>=1e-6||require("./replay-receipt.json").exactOriginalTeacherCheckpointFiles!==36)process.exit(1)'
for j in 0 1 2; do for k in final 0 1 2 3; do for arm in independent joint; do echo "$j $k $arm"; done;done;done | xargs -n3 -P6 bash -c 'j=$0;k=$1;arm=$2; p=source$j; tag=s$j; if [[ $k != final ]];then p=$p-inner$k;tag=$tag-inner$k;fi; ./teacher "$arm-$tag" "$arm" "$p-runs-private.u32" > "$arm-$tag-private.log"'
python - <<'PY'
import json,pathlib
rows=[]
for j in range(3):
 for k in ['final',0,1,2,3]:
  tag=f's{j}'+('' if k=='final' else f'-inner{k}')
  a=[json.loads(x) for x in pathlib.Path(f'independent-{tag}-private.log').read_text().splitlines()]
  b=[json.loads(x) for x in pathlib.Path(f'joint-{tag}-private.log').read_text().splitlines()]
  assert len(a)==len(b)==2
  for x,y in zip(a,b):
   for s in ('epoch','runs','known','featureOccurrences','weightUpdates'):assert x[s]==y[s],(j,k,s)
  assert pathlib.Path(f'independent-{tag}-ep0.bin').read_bytes()==pathlib.Path(f'joint-{tag}-ep0.bin').read_bytes()
  assert pathlib.Path(f'independent-{tag}-ep2.bin').read_bytes()!=pathlib.Path(f'joint-{tag}-ep2.bin').read_bytes()
  rows.append({'source':j,'inner':k,'independent':a,'joint':b,'sameInitialWeights':True,'differentFinalWeights':True})
json.dump({'matched':True,'tablesPerArm':4,'tableBits':18,'codeBits':2,'paddedCheckpointBytes':262148,'runs':rows},open('train-aggregate.json','x'),indent=2)
PY
sha256sum *-ep2.bin *-ep2.json > teachers-freeze-private.sha256
