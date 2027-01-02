#!/bin/bash
set -euo pipefail
[[ $(sha256sum DESIGN.md | cut -d" " -f1) == d581e3113f81d5880c71983614508c5610bc56a9696f8c0fddbec35cc9841486 ]]
python -c "import json;assert json.load(open('oracle-aggregate.json'))['allProtectedOraclePass']"
pids=()
for k in 0 1 2;do for s in 6101 7103;do for a in bce plain protected;do
 ./aux $a-f$k-s$s ../T399-expected-word-ratio/replay-f$k-s$s-state-private.bin ../T338-natural-train-extended/new-f$k-private.u32 ../T341-combined-natural-nested/f$k-soft.f32 ../T341-combined-natural-nested/f$k-weights.f32 f$k-idx-private.u32 f$k-runs-private.u32 f$k-s$s-f0-private.txt f$k-s$s-metrics-private.txt f$k-s$s-plain-oracle-private.u8 f$k-s$s-protected-oracle-private.u8 $a >$a-f$k-s$s-private.log &
 pids+=("$!")
done;done;done
for p in "${pids[@]}";do wait "$p";done
pids=()
for k in 0 1 2;do for s in 6101 7103;do for a in disabled-plain disabled-protected;do
 ./aux $a-f$k-s$s ../T399-expected-word-ratio/replay-f$k-s$s-state-private.bin ../T338-natural-train-extended/new-f$k-private.u32 ../T341-combined-natural-nested/f$k-soft.f32 ../T341-combined-natural-nested/f$k-weights.f32 f$k-idx-private.u32 f$k-runs-private.u32 f$k-s$s-f0-private.txt f$k-s$s-metrics-private.txt f$k-s$s-plain-oracle-private.u8 f$k-s$s-protected-oracle-private.u8 $a >$a-f$k-s$s-private.log &
 pids+=("$!")
done;done;done
for p in "${pids[@]}";do wait "$p";done
python - <<'PY'
import json,pathlib
p=pathlib.Path('.');out=[];same=0
for k in range(3):
 for s in (6101,7103):
  for a in ('bce','plain','protected','disabled-plain','disabled-protected'):
   for suf in ('bin','json'):
    assert (p/f'{a}-f{k}-s{s}-step0.{suf}').read_bytes()==(p/f'../T341-combined-natural-nested/new-f{k}-s{s}-ep4.{suf}').read_bytes()
   if a.startswith('disabled'):
    for step in range(9):
     for suf in ('bin','json'):
      assert (p/f'{a}-f{k}-s{s}-step{step}.{suf}').read_bytes()==(p/f'bce-f{k}-s{s}-step{step}.{suf}').read_bytes()
   else:
    rows=[json.loads(l)for l in open(p/f'{a}-f{k}-s{s}-private.log')];assert [r['step']for r in rows]==list(range(9))
    out.append({'fold':k,'seed':s,'arm':a,'trajectory':rows,'zeroStepExact':True})
  same+=all((p/f'plain-f{k}-s{s}-step8.{suf}').read_bytes()==(p/f'protected-f{k}-s{s}-step8.{suf}').read_bytes()for suf in ('bin','json'))
x={'scope':'Same exact native replay state, same rows and 8 full-batch QAT updates, legal oracle flags exact C++ vs JS on every arm; hinge regret inequality checked every run/update. Both disabled switches byte-exact matched BCE every stage. No certificate/outer score.','models':out,'plainProtectedFinalExactCount':same,'noProtectionDifference':same==6}
(p/'fit-aggregate.json').write_text(json.dumps(x,indent=2)+'\n');print('final plain/protected exact models',same)
PY
