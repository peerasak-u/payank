#!/bin/bash
set -euo pipefail
[[ -f replay-aggregate.json && -f extract-aggregate.json && -f test-aggregate.json ]]
pids=()
for k in 0 1 2;do for s in 6101 7103;do for a in bce ratio constrained;do
 ./aux $a-f$k-s$s replay-f$k-s$s-state-private.bin ../T338-natural-train-extended/new-f$k-private.u32 ../T341-combined-natural-nested/f$k-soft.f32 ../T341-combined-natural-nested/f$k-weights.f32 f$k-idx-private.u32 f$k-spans-private.u32 f$k-meta-private.txt $a >$a-f$k-s$s-private.log &
 pids+=("$!")
done;done;done
for p in "${pids[@]}";do wait "$p";done
# Exact disabled switches on all six seed/folds; same optimizer/matrices.
pids=()
for k in 0 1 2;do for s in 6101 7103;do for a in disabled-ratio disabled-constrained;do
 ./aux $a-f$k-s$s replay-f$k-s$s-state-private.bin ../T338-natural-train-extended/new-f$k-private.u32 ../T341-combined-natural-nested/f$k-soft.f32 ../T341-combined-natural-nested/f$k-weights.f32 f$k-idx-private.u32 f$k-spans-private.u32 f$k-meta-private.txt $a >$a-f$k-s$s-private.log &
 pids+=("$!")
done;done;done
for p in "${pids[@]}";do wait "$p";done
python - <<'PY'
import json,pathlib
p=pathlib.Path('.');out=[]
for k in range(3):
 for s in (6101,7103):
  for a in ('bce','ratio','constrained','disabled-ratio','disabled-constrained'):
   for suf in ('bin','json'):
    assert (p/f'{a}-f{k}-s{s}-step0.{suf}').read_bytes()==(p/f'replay-f{k}-s{s}-ep4.{suf}').read_bytes()
   if a.startswith('disabled'):
    for step in range(0,33,4):
     for suf in ('bin','json'):
      assert (p/f'{a}-f{k}-s{s}-step{step}.{suf}').read_bytes()==(p/f'bce-f{k}-s{s}-step{step}.{suf}').read_bytes()
   else:
    rows=[json.loads(l)for l in open(p/f'{a}-f{k}-s{s}-private.log')]
    assert [r['step']for r in rows]==list(range(0,33,4))
    out.append({'fold':k,'seed':s,'arm':a,'trajectory':rows,'zeroStepExact':True,'fitPass':(rows[-1]['gS']>=-1e-8 and rows[-1]['gM']>=-1e-8)if a=='constrained'else None})
x={'scope':'Same exact replay state/rows/32 full batch QAT updates, both disabled switches byte-exact matched BCE every stage, no certificate/outer score.','models':out,'allConstrainedFitPass':all(q['fitPass']for q in out if q['arm']=='constrained')}
(p/'fit-aggregate.json').write_text(json.dumps(x,indent=2)+'\n');print('allConstrainedFitPass',x['allConstrainedFitPass'])
PY
