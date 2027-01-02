import json,numpy as np,pathlib
P=pathlib.Path('.')
out=[]
for k in range(3):
 pre=f'cert-f{k}'
 M=np.fromfile(pre+'-matrix-private.u32',dtype='<u4').reshape(-1,43)
 old=np.fromfile(pre+'-old-private.u8',dtype='u1');new=np.fromfile(pre+'-corrected-private.u8',dtype='u1');marks=np.fromfile(pre+'-marks-private.u8',dtype='u1');base=np.fromfile(pre+'-base-private.u8',dtype='u1').astype(bool)
 assert len(M)==len(old)==len(new)==len(marks)==len(base) and np.array_equal(M[:,0],old) and np.array_equal(old[base],new[base]) and np.all(np.isin(marks,[0,1]))
 w=1+.5*marks.astype(np.float64)
 for c in [0,1]:
  ix=base&(old==c);w[ix]*=ix.sum()/w[ix].sum()
 add=~base;w[add]*=int(add.sum())/w[add].sum()
 w=w.astype('<f4')
 for c in [0,1]:
  ix=base&(old==c);assert abs(float(w[ix].sum(dtype=np.float64))-ix.sum())<.02
 masses=lambda a,x:[float(x[add&(a==c)].sum(dtype=np.float64))for c in [0,1]]
 oldm=masses(old,w);newm=masses(new,w)
 assert min(oldm)>0 and min(newm)>0
 ratio=[a/b for a,b in zip(oldm,newm)]
 if not all(np.isfinite(r)and .5<=r<=2 for r in ratio):raise RuntimeError('preregistered mass ratio gate')
 wmass=w.copy()
 for c in [0,1]:wmass[add&(new==c)]*=ratio[c]
 mass=masses(new,wmass)
 assert max(abs(a-b)for a,b in zip(oldm,mass))<.02
 # base rows retained exact; all add arms same matrix bytes and order, target vectors differ only at correction positions.
 assert np.array_equal(w[base],wmass[base])
 M[base].tofile(pre+'-noadd-matrix-private.u32')
 old[base].astype('<f4').tofile(pre+'-noadd-target-private.f32')
 w[base].tofile(pre+'-noadd-weight-private.f32')
 old.astype('<f4').tofile(pre+'-old-target-private.f32');new.astype('<f4').tofile(pre+'-corrected-target-private.f32')
 w.tofile(pre+'-shared-weight-private.f32');wmass.tofile(pre+'-mass-weight-private.f32')
 out.append({'outerExcluded':k,'basePositions':int(base.sum()),'partialPositions':int(add.sum()),'oldPartialCounts':[int((add&(old==c)).sum())for c in [0,1]],'newPartialCounts':[int((add&(new==c)).sum())for c in [0,1]],'oldPartialMass':oldm,'newPartialMass':newm,'priorControlRatios':ratio,'massControlCorrectedMass':mass,'changedPositions':int((old!=new).sum()),'sameBaseTargetsWeights':True,'exactFeatureMatrixMatched':True})
P.joinpath('weight-aggregate.json').write_text(json.dumps({'pools':out,'pass':True},indent=2)+'\n')
print(json.dumps(out,indent=2))
