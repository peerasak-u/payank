import json,numpy as np,pathlib,hashlib
P=pathlib.Path.cwd();X=np.memmap(P.parent/'payank-t114-granularity-ablation/trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
groups=json.load(open('feature-config.json'))['groups']
H=1<<18;features=X[:,2:];arms={}
for arm,drop in groups.items():
 keep=[i for i in range(41) if i not in drop]
 f=features[:,keep]
 obs=np.bincount((f & (H-1)).reshape(-1),minlength=H)
 d=np.bincount((features[:,drop]&(H-1)).reshape(-1),minlength=H)if drop else np.zeros(H,dtype=np.int64)
 arms[arm]={'keptColumns':keep,'droppedColumns':drop,'columns':len(keep),'occurrences':int(obs.sum()),'occupiedB18Buckets':int((obs>0).sum()),'unoccupiedB18Buckets':int((obs==0).sum()),'occupiedDroppedB18Buckets':int((d>0).sum()),'sharedAcrossRetainedDroppedBuckets':int(((obs>0)&(d>0)).sum()),'distinct20bitFeatureHashes':len(np.unique(f)),'parameterSlots':H,'rawPackedWeightBytes':H//4+5}
o={'scope':'Identical v11 T114 hard-S jointly trusted features, counts before training; retained and dropped columns can share hashed bucket, so contributions (not buckets) must be omitted.','positions':len(X),'arms':arms}
(P/'occupancy-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
