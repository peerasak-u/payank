import numpy as np,json,pathlib
P=pathlib.Path('..');N=P/'T341-combined-natural-nested';T=P/'T378-structured-teacher';out=[]
for k in range(3):
 old=np.memmap(P/f'rebuild/fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 new=np.memmap(P/f'T338-natural-train-extended/new-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 soft=np.fromfile(N/f'f{k}-soft.f32',dtype='<f4');weights=np.fromfile(N/f'f{k}-weights.f32',dtype='<f4')
 assert np.array_equal(old,new[:len(old)]) and len(new)-len(old)==34639 and len(soft)==len(weights)==len(new)
 assert np.array_equal(soft[:len(old)],np.fromfile(P/f'T278-nested-distill-oof/outer{k}-soft-private.f32',dtype='<f4'))
 assert np.array_equal(weights[:len(old)],np.fromfile(P/f'T277-long-gradient-oof/fold{k}-weights-private.f32',dtype='<f4'))
 assert np.array_equal(soft[len(old):],new[len(old):,0])
 for s in (6101,7103):
  for a in ('plain','structured'):
   q=np.fromfile(T/f'{a}-f{k}-s{s}-private.f32',dtype='<f4');assert len(q)==len(old) and np.isfinite(q).all() and ((q>=0)&(q<=1)).all()
   z=np.concatenate([q,soft[len(old):]]);assert np.array_equal(z[:len(old)],q) and np.array_equal(z[len(old):],soft[len(old):]);z.tofile(f'{a}-f{k}-s{s}-private.f32')
 out.append({'fold':k,'oldPositions':len(old),'naturalPositions':len(new)-len(old),'oldMatrixExact':True,'T378OldTargetsExact':True,'naturalHardTargetsExact':True,'originalWeightsExact':True})
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
