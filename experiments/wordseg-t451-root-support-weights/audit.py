import json,numpy as np,collections
from pathlib import Path
P=Path('.');R=json.load(open('../rebuild/group-roots-private.json'));N=json.load(open('../rebuild/row-counts-private.json'));elig=json.load(open('../T446-capacity-ceiling/rows-private.json'));selected={r['i']for r in elig}
t440=json.load(open('../T440-signature-density-design/membership-private.json'))['fit']
old=np.memmap('../T440-signature-density-design/fit-matrix-private.u32',mode='r',dtype='<u4').reshape(-1,43)
oldroot=np.fromfile('../T440-signature-density-design/fit-root-private.u32',dtype='<u4')
fit=np.memmap('../T449-duration-full-fit/fit-matrix-private.u32',mode='r',dtype='<u4').reshape(-1,43)
pos=0;rows=[];root=[]
for i in t440:
 n=N[i]
 if i in selected:
  rows.append(np.asarray(old[pos:pos+n]));root.append(oldroot[pos:pos+n])
  assert (oldroot[pos:pos+n]==R[i]).all()
 pos+=n
assert pos==len(old)==len(oldroot) and np.array_equal(np.concatenate(rows),fit)
root=np.concatenate(root);assert len(root)==len(fit)==55243 and len(np.unique(root))==1610
F=np.asarray(fit[:,2:33]);assert F.max()<1<<20
B=1<<20;ids=F.flatten();rr=np.repeat(root,31)
keys=(ids.astype(np.uint64)<<32)|rr.astype(np.uint64)
uniq=np.unique(keys)
support=np.bincount((uniq>>32).astype(np.int64),minlength=B)
occ=np.bincount(ids,minlength=B)
assert (support<=occ).all() and np.array_equal(support>0,occ>0)
# pure slot and mixed: only collect abstract group count, not literal identities.
slot=np.tile(np.arange(31,dtype=np.uint32),len(F))
k=(ids.astype(np.uint64)<<5)|slot.astype(np.uint64)
slot_count=np.bincount((np.unique(k)>>5).astype(np.int64),minlength=B)
assert np.array_equal(slot_count>0,support>0)
rare=(support>0)&(support<=2); touched=support>0
bins=[(1,1),(2,2),(3,5),(6,15),(16,1<<30)]
group=[{'supportMin':a,'supportMax':b,'buckets':int(((support>=a)&(support<=b)).sum()),'occurrences':int(occ[(support>=a)&(support<=b)].sum())}for a,b in bins]
out={'scope':'T449 FIT only parameter-bank support; no model or held scoring','knownGaps':len(fit),'roots':int(len(np.unique(root))),'touchedBuckets':int(touched.sum()),'rareTouched':int(rare.sum()),'rareFraction':float(rare.sum()/touched.sum()),'slotMixed':int((slot_count>1).sum()),'supportGroups':group,'seeds':{}}
for seed in [6101,7103]:
 a=[]
 for ep in [4,16]:
  p=Path(f'../T449-duration-full-fit/C-s{seed}-ep{ep}.bin');b=np.fromfile(p,dtype='u1');lev=b[:8].view('i1');assert len(b)==B+8 and b[8:].max()<8
  w=lev[b[8:]].astype(np.int16);assert not (w[~touched]!=0).any();a.append(w)
 gain=(a[0]==0)&(a[1]!=0);loss=(a[0]!=0)&(a[1]==0)
 s={'newlyNonzero':int(gain.sum()),'newlyNonzeroRare':int((gain&rare).sum()),'rareGainFraction':float((gain&rare).sum()/max(1,gain.sum())),'newlyZero':int(loss.sum()),'scopes':{}}
 for ep,w in zip((4,16),a):
  ss=[]
  for lo,hi in bins:
   k=(support>=lo)&(support<=hi);ss.append({'Lo':lo,'Hi':hi,'nonzero':int((k&(w!=0)).sum()),'absWeightOccurrenceMass':int(np.sum(occ[k]*np.abs(w[k]),dtype=np.int64))})
  s['scopes'][str(ep)]=ss
 out['seeds'][str(seed)]=s
# prospective placebo strata on touched buckets only, group by exact total occurrence count
# and single active namespace slot vs mixed (distinct slots not shared).
# Build pure slot for single-support bucket by unique key.
uniqslot=np.unique(k) if False else np.unique((ids.astype(np.uint64)<<5)|slot.astype(np.uint64))
single=np.full(B,31,dtype=np.uint8)
bkt=(uniqslot>>5).astype(np.int64); sl=(uniqslot&31).astype(np.uint8);pure=slot_count[bkt]==1;single[bkt[pure]]=sl[pure]
strata=collections.defaultdict(list)
for i in np.flatnonzero(touched):
 strata[(int(occ[i]),int(single[i]))].append(int(i))
var=0;rarevar=0;strata_n=0
for v in strata.values():
 z=rare[v]
 if z.any() and not z.all():strata_n+=1;var+=len(v);rarevar+=int(z.sum())
out['placeboPotential']={'exactOccurrenceAndSlotStrata':len(strata),'variableStrata':strata_n,'variableBuckets':var,'variableRareBuckets':rarevar,'rareVariableFraction':float(rarevar/max(1,rare.sum()))}
out['mechanismGate']=out['rareFraction']>=.3 and all(s['rareGainFraction']>=.4 and s['newlyNonzeroRare']>=5000 for s in out['seeds'].values())
json.dump(out,open('audit-aggregate.json','x'),indent=2)
# mapping kept privately in exact typed arrays for follow-up if warranted
support.astype('<u4').tofile('root-support-private.u32');occ.astype('<u4').tofile('occurrence-private.u32');single.tofile('slot-private.u8')
print(json.dumps(out,indent=2))
