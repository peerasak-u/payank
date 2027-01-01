import pathlib,numpy as np,json
P=pathlib.Path.cwd();H=1<<18
X=np.memmap('control/clean-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);b=len(X)
base=np.bincount((X[:,2:]&(H-1)).reshape(-1),minlength=H)
out={'scope':'Hash-bucket novelty in fixed b18 table (41 model features; collision-prone, not unique linguistic types). Base support and 8000 added positions. No eval.','basePositions':b,'baseObservedBuckets':int((base>0).sum()),'arms':{}}
for a in sorted(P.glob('t??-*')):
 if not (a/'clean-features-private.u32').exists():continue
 x=np.memmap(a/'clean-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)[b:]
 f=x[:,2:]&(H-1);hits=np.bincount(f.reshape(-1),minlength=H);new=(hits>0)&(base==0)
 out['arms'][a.name]={'distinctAddedBuckets':int((hits>0).sum()),'newBuckets':int(new.sum()),'newBucketOccurrences':int(hits[new].sum()),'positionsWithNewBucket':int((base[f]==0).any(1).sum()),'shortPositiveRate':float(x[:,0].mean()),'longPositiveRate':float(x[:,1].mean())}
(P/'hash-novelty-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
