#!/bin/bash
set -euo pipefail
g++ -O3 -std=c++17 -DWIDTH=20 replay.cpp -o replay
pids=()
for k in 0 1 2;do for s in 6101 7103;do
 ./replay replay-f$k-s$s ../T338-natural-train-extended/new-f$k-private.u32 .01432486979788792 .06 0 4 - 0 $s ../T341-combined-natural-nested/f$k-soft.f32 ../T341-combined-natural-nested/f$k-weights.f32 >replay-f$k-s$s-private.log &
 pids+=("$!")
done;done
for p in "${pids[@]}";do wait "$p";done
python - <<'PY'
import pathlib,json,hashlib
p=pathlib.Path('.');r=pathlib.Path('../T341-combined-natural-nested');out=[]
for k in range(3):
 for s in (6101,7103):
  for e in (0,1,2,4):
   for suf in ('bin','json'):
    a=p/f'replay-f{k}-s{s}-ep{e}.{suf}';b=r/f'new-f{k}-s{s}-ep{e}.{suf}';assert a.read_bytes()==b.read_bytes(),str(a)
  f=p/f'replay-f{k}-s{s}-state-private.bin';assert f.stat().st_size==12+9*(1<<20)
  out.append({'fold':k,'seed':s,'exactCheckpointFiles':8,'stateBytes':f.stat().st_size,'stateSHA256':hashlib.sha256(f.read_bytes()).hexdigest()})
json.dump({'scope':'Original T341 replay unchanged arithmetic/RNG; latent and AdaGrad serialized at ep4, every saved checkpoint/config byte exact. No score/evaluation.','models':out},open('replay-aggregate.json','w'),indent=2);print(out)
PY
