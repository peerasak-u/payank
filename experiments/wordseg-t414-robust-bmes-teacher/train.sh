#!/bin/bash
set -euo pipefail
node -e 'if(!require("./readiness-aggregate.json").pass||require("./dro-math-aggregate.json").massMax>1e-12||!require("./unit-parity-aggregate.json").unitWeightOrdinaryParity)process.exit(1)'
pids=()
for j in 0 1 2; do for arm in independent joint; do for weight in ordinary robust; do
 ./teacher "$weight-$arm-s$j" "$arm" "source$j-runs-private.u32" "$weight" "source$j-groups-private.u32" "source$j-group-config-private.txt" > "$weight-$arm-s$j-private.log" & pids+=("$!")
done;done;done
for p in "${pids[@]}";do wait "$p";done
python - <<'PY'
import json,pathlib
P=pathlib.Path('.');rows=[];gates=[]
for j in range(3):
 log={};rv={}
 for a in ['independent','joint']:
  for w in ['ordinary','robust']:
   name=f'{w}-{a}-s{j}';log[w+'-'+a]=[json.loads(x)for x in (P/f'{name}-private.log').read_text().splitlines()];assert len(log[w+'-'+a])==2
   rv[w+'-'+a]=[json.load(open(P/f'{name}-ep{ep}-risk-private.json')) for ep in (1,2)]
  for ep in (0,1):
   for ext in ('bin','json'):
    assert (P/f'ordinary-{a}-s{j}-ep{ep}.{ext}').read_bytes()==(P/f'robust-{a}-s{j}-ep{ep}.{ext}').read_bytes()
  assert (P/f'ordinary-{a}-s{j}-ep1-state-private.bin').read_bytes()==(P/f'robust-{a}-s{j}-ep1-state-private.bin').read_bytes()
  assert rv['ordinary-'+a][0]==rv['robust-'+a][0]
  differ=(P/f'ordinary-{a}-s{j}-ep2.bin').read_bytes()!=(P/f'robust-{a}-s{j}-ep2.bin').read_bytes()
  r=rv['robust-'+a][0]
  if a=='joint':gates.append(bool(differ and r['maxDeviation']>=.02 and r['nontrivialFraction']>=.10))
 for ep in (0,1):
  for k in ['epoch','runs','known','featureOccurrences','weightUpdates']:
   assert len({v[ep][k]for v in log.values()})==1
 rows.append(dict(source=j,training=log,risk=rv,ep1StateParity=True))
o=dict(matched=True,runs=rows,noOpGates=gates,noOpPass=all(gates));json.dump(o,open('train-aggregate.json','w'),indent=2)
print('NOOP',gates,[(r['source'],r['risk']['robust-joint'][0]['maxDeviation'],r['risk']['robust-joint'][0]['nontrivialFraction'])for r in rows])
PY
