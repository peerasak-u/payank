"""Independent prepared-data exposure counters for predeclared S8; no official metrics or training."""
from pathlib import Path
import numpy as np,json,collections,statistics
root=Path(__file__).resolve().parent.parent;d=root/'s6/data'; targets=root/'s4/models/teacher-train-logits.f16';mass=collections.defaultdict(float)
for l in open(d/'train.jsonl'):
 r=json.loads(l);mass[r['source']]+=len(r['text'])*r['weight']
med=statistics.median(mass.values());mult={s:max(.6,min(2.,(med/m)**.35)) for s,m in mass.items()};rn=sum(mass.values())/sum(m*mult[s] for s,m in mass.items());mult={s:m*rn for s,m in mult.items()}
y=np.fromfile(d/'train.y.bin',dtype=np.uint8).reshape(-1,12);mask=np.fromfile(d/'train.mask.bin',dtype=np.uint8).reshape(-1,12);soft=np.fromfile(targets,dtype='<f2').reshape(-1,12);runs=[json.loads(l) for l in open(d/'train.runs.jsonl')];weak={'wiki','tatoeba','talpco-weakword','syntheticNER'};off=np.arange(12)[None,:];out=collections.defaultdict(lambda:dict(activeHardMass=0.,eligibleAdd=0,eligibleRemove=0,activeAdd=0,activeRemove=0,removedAddMass=0.,removedRemoveMass=0.))
for l in open(d/'train.index.jsonl'):
 r=json.loads(l);s=r['source'];w=r['weight']*mult[s];a=r['offset']+(r['lo']-r['start']);b=r['offset']+(r['hi']-r['start']);m=mask[a:b]>0;t=out[s];t['activeHardMass']+=float(m.sum())*w
 if s not in weak:continue
 sy=runs[r['runId']]['sy'][r['lo']:r['hi']];valid=off<np.array([e-st for st,e in sy])[:,None]
 add=(soft[a:b]>2.4)&(y[a:b]==0)&(off==0)&valid;remove=(soft[a:b]<-2.4)&(y[a:b]>0)&(off>0)&valid
 for name,q in [('Add',add),('Remove',remove)]:
  t['eligible'+name]+=int(q.sum());active=int((q&m).sum());t['active'+name]+=active;t['removed'+name+'Mass']+=.8*active*w
allmass=sum(v['activeHardMass'] for v in out.values());removed=sum(v['removedAddMass']+v['removedRemoveMass'] for v in out.values());print(json.dumps({'bySource':out,'allActiveHardMass':allmass,'removedHardMass':removed,'fractionRemoved':removed/allmass,'note':'S8 hard BCE denominator remains original mass; weighted removal combines selective label damping with global hard/soft balance shift. No official input/metric.'},indent=2))
