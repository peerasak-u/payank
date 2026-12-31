"""Frozen held-only score ranking diagnostic; no new threshold or model choice."""
import json,sys,pathlib,numpy as np
from sklearn.metrics import roc_auc_score
P=pathlib.Path(sys.argv[1]);A=json.load(open('fit-selection.json'))['arms'];out=[]
for a in A:
 mode=a['arm'];c=np.arange(4,45)if mode=='base'else np.arange(4,69)if mode=='geometry'else np.r_[np.arange(4,45),np.arange(69,93)]
 q=np.fromfile(mode+'.bin',np.int8);r={'arm':mode}
 for k in ['held','familyHeld']:
  d=np.memmap(P/(k+'.u32'),dtype='<u4',mode='r').reshape(-1,93);z=q[d[:,c]].sum(1,dtype=np.int32)*a['scale']+a['bias'];y=d[:,2];j=d[:,3]>0
  r[k]={name:{'positions':int(m.sum()),'cutPositive':int(y[m].sum()),'AUC':roc_auc_score(y[m],z[m])}for name,m in [('all',np.ones(len(d),bool)),('junction',j),('interior',~j)]}
 out.append(r)
pathlib.Path('threshold-free-aggregate.json').write_text(json.dumps({'arms':out,'scope':'Threshold-free ROC AUC of frozen cut scores on held partitions, not calibration or selection; junction vs within-syllable separately.'},indent=2));print(json.dumps(out))
