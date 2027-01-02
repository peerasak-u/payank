import numpy as np,json,pathlib,collections,hashlib
P=pathlib.Path('..');S=P/'T312-human-long-anchored-silver';N=P/'T341-combined-natural-nested';A=P/'T338-natural-train-extended'
pr=json.load(open(S/'prepare-aggregate.json'));review=json.load(open(S/'review-aggregate.json'));assert review['gate'] and sorted(review['passingStrata'])==[0,2]
rng=np.random.default_rng(36801);out=[]
for k in range(3):
 m=np.memmap(P/f'rebuild/fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 old=np.fromfile(A/f'new-f{k}-private.u32',dtype='<u4').reshape(-1,43)
 frozen=np.memmap(S/f'new-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 assert len(frozen)==len(m)+15000 and len(old)==len(m)+34639 and np.array_equal(m,old[:len(m)]) and np.array_equal(m,frozen[:len(m)])
 x=frozen[len(m):];assert np.array_equal(x[:,0],x[:,1])
 assert [int((x[:,0]==0).sum()),0,int((x[:,0]==1).sum())]==pr[k]['pairCounts']
 # Validate the exact frozen suffix is a multiset subset of the original trusted eligible silver rows. Never resample source.
 silver=np.memmap(S/f'silver-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 elig=silver[silver[:,0]==silver[:,1]]
 assert len(elig)==pr[k]['eligibleSilver']
 c=collections.Counter(a.tobytes() for a in elig);q=collections.Counter(a.tobytes() for a in x);assert not(q-c)
 soft=np.fromfile(N/f'f{k}-soft.f32',dtype='<f4');w=np.fromfile(N/f'f{k}-weights.f32',dtype='<f4')
 orig=old.copy();suffix=old[len(m):];assert np.array_equal(suffix[:,0],suffix[:,1]) and np.array_equal(soft[len(m):],suffix[:,0]) and len(soft)==len(w)==len(old)
 selected=[]
 for code in (0,1):
  desired=x[x[:,0]==code];cand=np.flatnonzero(suffix[:,0]==code);ix=np.sort(rng.choice(cand,len(desired),replace=False));suffix[ix]=desired;selected.extend(ix.tolist())
 selected=np.sort(np.asarray(selected));assert len(selected)==15000 and len(np.unique(selected))==15000
 mask=np.ones(len(suffix),dtype=bool);mask[selected]=False
 assert np.array_equal(orig[:len(m)],old[:len(m)]) and np.array_equal(orig[:,0:2],old[:,0:2]) and np.array_equal(orig[len(m):][mask],suffix[mask])
 assert collections.Counter(a.tobytes() for a in suffix[selected])==q
 old.tofile(f'replace-f{k}-private.u32');selected.astype('<u4').tofile(f'replace-f{k}-indices-private.u32')
 out.append({'fold':k,'basePositions':len(m),'suffixPositions':len(suffix),'replaced':len(selected),'pairCounts':pr[k]['pairCounts'],'exactFrozenSource':True,'oldPrefixExact':True,'allLabelsExact':True,'unselectedSuffixExact':True,'fullSoftWeightsUnchanged':True,'sourceMembershipVerified':True})
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
