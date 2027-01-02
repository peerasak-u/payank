import numpy as np,json,pathlib,hashlib,re
P=pathlib.Path('../rebuild');T=pathlib.Path('../T278-nested-distill-oof');B=pathlib.Path('../T308-selective-routing');C=pathlib.Path('../T324-neural32-routing')
M=np.memmap(P/'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);fold=np.fromfile(P/'folds-private.u8',dtype=np.uint8);Y=np.asarray(M[:,0],np.float32)
E=json.load(open('extraction-aggregate.json')); cfgexp=json.load(open('prereg.json'));assert len(Y)==E['totalPositions']==len(fold)
seeds=cfgexp['seeds'];sha=lambda b:hashlib.sha256(b).hexdigest()
# Verify matrix and label source layout before constructing targets. 
for fit in (0,1,2):
 j=np.flatnonzero(fold==fit)
 fm=np.memmap(T/f'inner{fit}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 hard=np.fromfile(B/f'fit{fit}-hard-private.f32',dtype='<f4')
 assert np.array_equal(fm,M[j]) and np.array_equal(hard,Y[j])
for k in (0,1,2):
 ix=np.flatnonzero(fold!=k)
 fm=np.memmap(P/f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 weights=np.fromfile(f'../T277-long-gradient-oof/fold{k}-weights-private.f32',dtype='<f4')
 assert np.array_equal(fm,M[ix]) and len(weights)==len(ix) and np.isfinite(weights).all() and (weights>0).all()
out=[]
for s in seeds:
 cnn=[]
 for fit in (0,1,2):
  z=np.fromfile(C/f'fit{fit}-s{s}-oof-logits-private.f32',dtype='<f4')
  a=json.load(open(C/f'fit{fit}-s{s}-aggregate.json'))
  assert a['fitOwnFoldOnly'] and a['fitFold']==fit and a['seed']==s+fit and a['params']==20257
  assert a['trainPositions']==E['counts'][fit] and a['scorePositions']==E['stable']-E['counts'][fit]
  assert len(z)==len(M) and not np.isfinite(z[fold==fit]).any()
  for j in range(3):
   assert np.isfinite(z[fold==j]).sum()==(0 if j==fit else E['counts'][j])
  cnn.append(z)
 for k in range(3):
  ix=np.flatnonzero(fold!=k)
  Z=np.full(len(M),np.nan);G=np.full(len(M),np.nan);Q=np.full(len(M),np.nan,np.float32);sources=[]
  rest=[j for j in range(3) if j!=k]
  for fit,score in (rest,rest[::-1]):
   i=np.flatnonzero(fold==score);j=np.flatnonzero(fold==fit)
   assert len({k,fit,score})==3 and not np.isfinite(Z[i]).any() and not np.isfinite(G[i]).any() and not np.isfinite(Q[i]).any()
   # Exact original T278 teacher: b18 2bit, separate outer-specific checkpoint.
   name=T/f'outer{k}-inner{fit}';raw=np.fromfile(str(name)+'-ep2.bin',dtype=np.uint8);assert len(raw)==65541
   levels=raw[:4].view(np.int8).astype(np.int32);q=np.zeros(1<<18,dtype=np.uint8)
   for n in range(4):q[n::4]=(raw[4:-1]>>(n*2))&3
   cfg=json.load(open(str(name)+'-ep2.json'));assert cfg['bits']==18
   f=M[i,2:33]&((1<<18)-1);Z[i]=levels[q[f]].sum(axis=1)*cfg['scale']+cfg['bias']+.3
   # Independent b20 hard sparse model from T308 single-fold training. Signed margin relative to fixed threshold -.3.
   name=B/f'sparse-f{fit}-s{s}-ep4';raw=np.fromfile(str(name)+'.bin',dtype=np.uint8)
   assert len(raw)==8+(1<<20) and raw[8:].max()<8
   cfg=json.load(open(str(name)+'.json'));assert cfg['bits']==20
   log=(B/f'sparse-f{fit}-s{s}.log').read_text()
   assert re.search(r'checkpoint .*ep4 .* updates '+str(4*len(j))+r'\b',log)
   f=M[i,2:33]&((1<<20)-1);G[i]=raw[:8].view(np.int8).astype(np.int32)[raw[8:][f]].sum(axis=1)*cfg['scale']+cfg['bias']+.3
   Q[i]=cnn[fit][i];assert np.isfinite(Q[i]).sum()==E['counts'][score]
   sources.append({'fitFold':fit,'scoreFold':score,'fitPositions':len(j),'scorePositions':len(i),'contextPositions':int(np.isfinite(Q[i]).sum())})
  assert np.isfinite(Z[ix]).all() and np.isfinite(G[ix]).all() and not np.isfinite(Z[fold==k]).any() and not np.isfinite(G[fold==k]).any() and not np.isfinite(Q[fold==k]).any()
  p=(1/(1+np.exp(-np.clip(Z[ix]/2,-30,30)))).astype(np.float32)
  prior=np.fromfile(T/f'outer{k}-soft-private.f32',dtype='<f4')
  assert np.array_equal(prior,(.8*Y[ix]+.2*p).astype('<f4'))
  q=Q[ix];g=G[ix];y=Y[ix];stable=np.isfinite(q)
  conf=stable & (np.abs(q)>=cfgexp['contextAbsMin'])
  disagree=conf & ((q>0)!=(g>0))
  near=disagree & (np.abs(g)<=cfgexp['sparseAbsMax'])
  eligible=near & ((q>0)==(y>0))
  assert all(np.isfinite(q[eligible])) and ((q[eligible]>0)==(y[eligible]>0)).all() and ((g[eligible]>0)!=(y[eligible]>0)).all()
  c=(1/(1+np.exp(-np.clip(q[eligible]/2,-40,40)))).astype(np.float32)
  soft=prior.copy();soft[eligible]=(.8*y[eligible]+.2*c).astype('<f4')
  assert np.array_equal(soft[~eligible],prior[~eligible]) and np.isfinite(soft).all() and (soft>=0).all() and (soft<=1).all()
  soft.tofile(f'outer{k}-s{s}-soft-private.f32')
  out.append(dict(seed=s,outerFold=k,positions=len(ix),stable=int(stable.sum()),cnnConfident=int(conf.sum()),oppositeSparse=int(disagree.sum()),nearSparseMargin=int(near.sum()),selected=int(eligible.sum()),selectedCut=int((y[eligible]>0).sum()),selectedJoin=int((y[eligible]==0).sum()),changed=int((soft!=prior).sum()),meanAbsDelta=float(np.abs(soft-prior).mean()),meanSelectedAbsDelta=float(np.abs(soft[eligible]-prior[eligible]).mean()) if eligible.any() else 0,exactUnselectedFallback=True,originalLongWeightsUntouched=True,sources=sources))
pathlib.Path('target-aggregate.json').write_text(json.dumps({'groupExclusionVerified':True,'outerPositionsNeverUsedInFitOrTargets':True,'exactT278Replay':True,'folds':out},indent=2)+'\n')
print([(r['seed'],r['outerFold'],r['selected'],r['changed'],r['selectedCut'],r['selectedJoin'])for r in out])
