"""Independent cleaned train supervision diagnostic only: old teacher vs hard labels.
Not an accuracy estimate; no benchmark data."""
import json,collections,numpy as np,pathlib
d=pathlib.Path('s11/data');m=pathlib.Path('s11/models')
z=np.fromfile(m/'teacher-train-logits.f16',dtype='<f2').reshape(-1,12);y=np.fromfile(d/'train.y.bin',dtype=np.uint8).reshape(-1,12);mask=np.fromfile(d/'train.mask.bin',dtype=np.uint8).reshape(-1,12)
assert z.shape==y.shape==mask.shape
stat=collections.defaultdict(collections.Counter)
for l in open(d/'train.index.jsonl'):
 r=json.loads(l);a=r['offset'];b=a+r['length'];x=z[a:b];g=y[a:b];q=mask[a:b]>0;w=r['weight'];c=stat[r['source']]
 c['active']+=int(q.sum());c['weightedActive']+=float(q.sum()*w)
 wrong=((x>0)!=(g>0))&q;strong=wrong&(np.abs(x)>=2)
 c['signDisagree']+=int(wrong.sum());c['strongDisagree']+=int(strong.sum());c['weightedStrongDisagree']+=float(strong.sum()*w)
tot=collections.Counter()
for s,c in stat.items():tot.update(c);c['strongFraction']=c['strongDisagree']/max(1,c['active'])
tot['strongFraction']=tot['strongDisagree']/max(1,tot['active']);tot['weightedStrongFraction']=tot['weightedStrongDisagree']/max(1,tot['weightedActive'])
p=pathlib.Path('quality-t7/teacher-disagreement.json');p.write_text(json.dumps({'sources':stat,'total':tot,'note':'Old independently trained T1 targets with repaired positions replaced. Strong disagreement is uncertainty, not proof either teacher or hard labels correct. No benchmark data.'},indent=2));print('total',dict(tot));print('sources',{s:(c['active'],c['strongDisagree'],round(c['strongFraction']*100,2)) for s,c in stat.items()})
