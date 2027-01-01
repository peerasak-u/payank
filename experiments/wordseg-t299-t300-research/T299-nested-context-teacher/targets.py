import numpy as np,json,pathlib
P=pathlib.Path('../rebuild')
T=pathlib.Path('../T278-nested-distill-oof')
M=np.memmap(P/'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);fold=np.fromfile(P/'folds-private.u8',dtype=np.uint8);Y=np.asarray(M[:,0],np.float32)
E=json.load(open('extraction-aggregate.json'))
C=[np.fromfile(f'fit{j}-oof-logits-private.f32',dtype='<f4') for j in range(3)]
for fit,z in enumerate(C):
 assert len(z)==len(M) and not np.isfinite(z[fold==fit]).any()
 for j in range(3):
  assert np.isfinite(z[fold==j]).sum()==(0 if j==fit else E['counts'][j])
out=[]
for k in range(3):
 ix=np.flatnonzero(fold!=k);Z=np.full(len(M),np.nan);Q=np.full(len(M),np.nan,np.float32);sources=[]
 rest=[j for j in range(3) if j!=k]
 for fit,score in (rest,rest[::-1]):
  i=np.flatnonzero(fold==score);j=np.flatnonzero(fold==fit)
  assert k!=fit and k!=score and fit!=score and not np.isfinite(Z[i]).any()
  fm=np.memmap(T/f'inner{fit}-private.u32',dtype='<u4',mode='r').reshape(-1,43);assert np.array_equal(fm,M[j])
  name=T/f'outer{k}-inner{fit}';raw=np.fromfile(str(name)+'-ep2.bin',dtype=np.uint8);assert len(raw)==65541
  levels=raw[:4].view(np.int8).astype(np.int32);q=np.zeros(1<<18,dtype=np.uint8)
  for n in range(4):q[n::4]=(raw[4:-1]>>(n*2))&3
  cfg=json.load(open(str(name)+'-ep2.json'));assert cfg['bits']==18
  f=M[i,2:33]&((1<<18)-1);Z[i]=levels[q[f]].sum(axis=1)*cfg['scale']+cfg['bias']+.3
  Q[i]=C[fit][i];assert np.isfinite(Q[i]).sum()==E['counts'][score]
  sources.append({'fitFold':fit,'scoreFold':score,'fitPositions':len(j),'scorePositions':len(i),'contextPositions':int(np.isfinite(Q[i]).sum())})
 assert np.isfinite(Z[ix]).all() and not np.isfinite(Z[fold==k]).any() and not np.isfinite(Q[fold==k]).any()
 p=(1/(1+np.exp(-np.clip(Z[ix]/2,-30,30)))).astype(np.float32)
 prior=np.fromfile(T/f'outer{k}-soft-private.f32',dtype='<f4')
 assert np.array_equal(prior,(.8*Y[ix]+.2*p).astype('<f4'))
 eligible=np.isfinite(Q[ix]);c=(1/(1+np.exp(-np.clip(Q[ix][eligible]/2,-40,40)))).astype(np.float32)
 soft=prior.copy();soft[eligible]=(.8*Y[ix][eligible]+.2*(.75*p[eligible]+.25*c)).astype('<f4')
 assert np.array_equal(soft[~eligible],prior[~eligible]) and np.isfinite(soft).all()
 soft.tofile(f'outer{k}-soft-private.f32')
 decisionSparse=p[eligible]>.5;decisionContext=c>.5;gold=Y[ix][eligible]>.5
 out.append(dict(outerFold=k,positions=len(ix),contextBlended=int(eligible.sum()),exactSparseFallback=int((~eligible).sum()),changed=int((soft!=prior).sum()),meanAbsDelta=float(np.abs(soft-prior).mean()),sparseRightContextWrong=int((decisionSparse==gold).sum()-( (decisionSparse==gold)&(decisionContext==gold)).sum()),contextRightSparseWrong=int(((decisionSparse!=gold)&(decisionContext==gold)).sum()),sparseAgreement=float((decisionSparse==gold).mean()),contextAgreement=float((decisionContext==gold).mean()),sources=sources))
pathlib.Path('target-aggregate.json').write_text(json.dumps({'groupExclusionVerified':True,'outerPositionsNeverUsedInFitOrTargets':True,'exactT278ReproductionAndNonEGCFallback':True,'folds':out},indent=2)+'\n')
print(out)
