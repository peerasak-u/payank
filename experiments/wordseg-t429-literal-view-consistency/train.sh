#!/bin/bash
set -euo pipefail
node -e 'if(!require("./readiness-aggregate.json").pass||!require("./math-aggregate.json").pass||!require("./prepare-aggregate.json").exactMatrixParity)process.exit(1)'
common=(fit-matrix-private.u32 .01432486979788792 .06 0 4 - 0 6101 fit-hard-private.f32 fit-weight-private.f32)
./native-qat D "${common[@]}" > D-private.log & p0=$!
./paired-qat U0 "${common[@]}" U 0 > U0-private.log & p1=$!
./paired-qat V0 "${common[@]}" V 0 > V0-private.log & p2=$!
wait "$p0";wait "$p1";wait "$p2"
python - <<'PY'
import pathlib,json
n=0
for a in ['U0','V0']:
 for e in [0,1,2,4]:
  for ext in ['bin','json']:
   assert pathlib.Path(f'{a}-ep{e}.{ext}').read_bytes()==pathlib.Path(f'D-ep{e}.{ext}').read_bytes(),(a,e,ext);n+=1
json.dump({'exactZeroAuxCheckpointFileComparisons':n,'bothMasks':True,'pass':True},open('no-op-aggregate.json','x'),indent=2)
PY
./paired-qat U "${common[@]}" U .5 > U-private.log & p1=$!
./paired-qat V "${common[@]}" V .5 > V-private.log & p2=$!
wait "$p1";wait "$p2"
python - <<'PY'
import pathlib,json,re
n=69977;T={1,2,3,4,5,14,15,*range(21,31)};out={}
for a in ['D','U0','V0','U','V']:
 text=pathlib.Path(f'{a}-private.log').read_text().splitlines();ep=[]
 for l in text:
  if l.startswith(a+' ep '):
   m=re.fullmatch(r'\S+ ep (\d+) loss (\S+) trainAccuracy (\S+) codeChanges (\d+) updates (\d+)',l);assert m and int(m[5])==n;ep.append({'epoch':int(m[1]),'fullBCE':float(m[2]),'trainAccuracyDescriptive':float(m[3]),'changes':int(m[4]),'updates':int(m[5])})
  elif l.startswith('paired ep '):
   t=l.split();assert int(t[2])==ep[-1]['epoch'] and int(t[6])==n and int(t[8])==31*n;mask=list(map(int,t[10:]));assert len(mask)==31 and sum(mask)==17*n and mask[0]==0 and mask[6]==0
   if a.startswith('V'):assert mask==[n if k in T else 0 for k in range(31)]
   ep[-1].update({'auxLoss':float(t[4]),'biasUpdates':int(t[6]),'slotUpdates':int(t[8]),'maskedOccurrences':mask})
 assert len(ep)==4;out[a]=ep
for a in ['U','V']:
 assert len(out[a])==len(out['D']);assert pathlib.Path(f'{a}-ep0.bin').read_bytes()==pathlib.Path('D-ep0.bin').read_bytes();assert pathlib.Path(f'{a}-ep4.bin').read_bytes()!=pathlib.Path('D-ep4.bin').read_bytes()
json.dump({'arms':out,'sameRowsOrderSupervisedMassAndSlotUpdates':True,'maskCardinalityExact':True,'pass':True},open('train-aggregate.json','x'),indent=2)
PY
sha256sum *-ep4.bin *-ep4.json > models-freeze-private.sha256
