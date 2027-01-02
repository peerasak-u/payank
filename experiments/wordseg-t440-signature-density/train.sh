#!/bin/bash
set -euo pipefail
node -e 'if(!require("./readiness-aggregate.json").pass||!require("./weight-aggregate.json").pass)process.exit(1)'
common=(fit-matrix-private.u32 .01432486979788792 .06 0 4 - 0 6101 fit-hard-private.f32)
./native-qat D "${common[@]}" fit-D-private.f32 > D-private.log & p0=$!
./native-qat D0 "${common[@]}" fit-D0-private.f32 > D0-private.log & p1=$!
wait "$p0";wait "$p1"
python - <<'PY'
import pathlib,json
n=0
for e in [0,1,2,4]:
 for ext in ['bin','json']:
  assert pathlib.Path(f'D0-ep{e}.{ext}').read_bytes()==pathlib.Path(f'D-ep{e}.{ext}').read_bytes(),(e,ext);n+=1
json.dump({'exactZeroExponentCheckpointFileComparisons':n,'pass':True},open('no-op-aggregate.json','x'),indent=2)
PY
./native-qat U "${common[@]}" fit-U-private.f32 > U-private.log & p1=$!
./native-qat S "${common[@]}" fit-S-private.f32 > S-private.log & p2=$!
wait "$p1";wait "$p2"
python - <<'PY'
import pathlib,json,re
n=68279;out={}
for a in ['D','D0','U','S']:
 ep=[]
 for l in pathlib.Path(f'{a}-private.log').read_text().splitlines():
  if l.startswith(a+' ep '):
   m=re.fullmatch(r'\S+ ep (\d+) loss (\S+) trainAccuracy (\S+) codeChanges (\d+) updates (\d+)',l);assert m and int(m[5])==n;ep.append({'epoch':int(m[1]),'weightedBCE':float(m[2]),'trainAccuracyDescriptive':float(m[3]),'changes':int(m[4]),'updates':int(m[5]),'slotUpdates':31*n})
 assert len(ep)==4;out[a]=ep
for a in ['U','S']:
 for ext in ['bin','json']:assert pathlib.Path(f'{a}-ep0.{ext}').read_bytes()==pathlib.Path(f'D-ep0.{ext}').read_bytes()
 assert pathlib.Path(f'{a}-ep4.bin').read_bytes()!=pathlib.Path('D-ep4.bin').read_bytes()
json.dump({'arms':out,'sameArchitectureInitRowsOrderAndUpdates':True,'pass':True},open('train-aggregate.json','x'),indent=2)
PY
sha256sum *-ep4.bin *-ep4.json > models-freeze-private.sha256
