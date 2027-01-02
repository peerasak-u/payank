import numpy as np,json,pathlib,collections,itertools
P=pathlib.Path('../rebuild'); N=np.fromfile(P/'trusted-features-private.u32',dtype=np.uint32).reshape(-1,43); n=len(N); y=N[:,0].astype(np.int64); assert set(y)=={0,1}
rootrow=np.array(json.load(open(P/'group-roots-private.json')),dtype=np.int64); counts=np.array(json.load(open(P/'row-counts-private.json')),dtype=np.int64); roots=np.repeat(rootrow,counts); assert len(roots)==n
src=json.load(open('source-private.json')); rs=collections.defaultdict(set)
for r,s in zip(rootrow,src):rs[int(r)].add(s)
Root,count=np.unique(roots,return_counts=True); w=1/np.bincount(roots)[roots]; denom=float(w.sum()); assert abs(denom-len(Root))<1e-8
B=N[:,2:33].copy();F=np.fromfile('full32-private.u32',np.uint32).reshape(n,31);T=np.fromfile('tuple-private.u32',np.uint32).reshape(n,31);tf=np.fromfile('tuple-full32-private.u32',np.uint32);ns=np.fromfile('tuple-namespace-private.u8',np.uint8);assert len(tf)==len(ns) and np.array_equal(F,tf[T]) and np.array_equal(B,F&((1<<20)-1))
def sig(a):
 # np.sort retains multiplicity; exact byte key (not a collision-prone digest)
 b=np.sort(a,axis=1); v=b.view(np.dtype((np.void,b.shape[1]*b.dtype.itemsize))).reshape(-1); _,i=np.unique(v,return_inverse=True);return i.reshape(-1)
def stats(i):
 a=np.bincount(i,weights=(1-y));b=np.bincount(i,weights=y);aw=np.bincount(i,weights=(1-y)*w);bw=np.bincount(i,weights=y*w)
 return {'classes':len(a),'conflictingClasses':int(np.sum((a>0)&(b>0))), 'unavoidableOccurrenceDisagreements':int(np.minimum(a,b).sum()),'unavoidableOccurrencePP':float(np.minimum(a,b).sum()/n*100),'unavoidableRootBalancedMass':float(np.minimum(aw,bw).sum()),'unavoidableRootBalancedPP':float(np.minimum(aw,bw).sum()/denom*100)},np.minimum(aw,bw)
i20,i32,it=map(sig,(B,F,T));s20,m20=stats(i20);s32,m32=stats(i32);st,mt=stats(it)
def parent(fine,coarse):
 p=np.full(fine.max()+1,-1,np.int64);p[fine]=coarse;assert np.array_equal(p[fine],coarse);return p
p32=parent(i32,i20);pt=parent(it,i20);parent(it,i32)
loss=m20-np.bincount(pt,weights=mt,minlength=len(m20));assert np.min(loss)>-1e-10
impact=set();rowpairs=0;single_pairs=0;single_roots=set();single_spots=collections.Counter();groups=0
order=np.argsort(i20,kind='stable'); splits=np.flatnonzero(np.diff(i20[order]))+1
for ii in np.split(order,splits):
 if loss[i20[ii[0]]]<=1e-12:continue
 # Opposite labels with different exact tuple-multiset and root; count each pair once.
 z=ii[y[ii]==0];o=ii[y[ii]==1];assert len(z) and len(o)
 bylabel=[z,o];members=[]
 for side in (0,1):
  j1=bylabel[side];j2=bylabel[1-side];opp_root=collections.Counter(roots[j2]);opp_fine=collections.Counter(it[j2]);opp_both=collections.Counter(zip(roots[j2],it[j2])); eligible=[]
  for j in j1:
   cnt=len(j2)-opp_root[roots[j]]-opp_fine[it[j]]+opp_both[(roots[j],it[j])]
   if cnt>0:
    eligible.append(int(j));impact.add(int(roots[j]));
    if side==0:rowpairs+=cnt
  members.append(eligible)
 if members[0] and members[1]:groups+=1
 # Strict one-slot syntactic alias, where ALL other active prehash inputs coincide.
 # Namespace order was asserted at extraction. Coarse equality implies changed slot same bucket.
 a,b=members
 for j in a:
  for k in b:
   if roots[j]==roots[k]:continue
   diff=np.flatnonzero(T[j]!=T[k]);
   if len(diff)==1:
    q=int(diff[0]);assert B[j,q]==B[k,q];single_pairs+=1;single_roots.update((int(roots[j]),int(roots[k])));single_spots[q]+=1
# Shared buckets are descriptive only. Count distinct (tuple,bucket) and cross namespace bucket membership.
bucket=tf&((1<<20)-1);bcnt=np.bincount(bucket,minlength=1<<20);pairs=np.unique(bucket.astype(np.uint64)*31+ns);bybn=np.bincount((pairs//31).astype(np.int64),minlength=1<<20)
srcs=collections.Counter(next(iter(rs[r])) if len(rs[r])==1 else 'mixed' for r in impact)
sourcecounts=sorted(srcs.values(),reverse=True);delta=s20['unavoidableRootBalancedPP']-st['unavoidableRootBalancedPP'];gate=bool(delta>=.1 and len(impact)>=100 and len(sourcecounts)>=2 and sourcecounts[1]>=30 and sourcecounts[0]<=.7*len(impact))
out={'scope':'Own original v13 trusted Thai train positions, no model/held data','positions':n,'roots':len(Root),'20bit':s20,'32bit':s32,'exactFinalMixerTuple':st,'avoidable20to32RootBalancedPP':s20['unavoidableRootBalancedPP']-s32['unavoidableRootBalancedPP'],'avoidable32toTupleRootBalancedPP':s32['unavoidableRootBalancedPP']-st['unavoidableRootBalancedPP'],'avoidableTotalRootBalancedPP':delta,'avoidableTotalOccurrencePP':s20['unavoidableOccurrencePP']-st['unavoidableOccurrencePP'],'positiveConflictLossGroups':int(np.sum(loss>1e-12)),'positiveLossGroupsWithDifferentRootAndFineOpposition':groups,'impactedDistinctRoots':len(impact),'impactedSourceCategoryCountsSorted':sourcecounts,'crossRootDifferentFineOppositeLabelRowPairs':rowpairs,'singleChangedSlotOppositeLabelRowPairs':single_pairs,'singleChangedSlotImpactedRoots':len(single_roots),'singleChangedSlotPairCounts':dict(sorted(single_spots.items())),'bucketSharingDescriptive':{'distinctTupleIds':len(tf),'occupied20bitBuckets':int(np.sum(bcnt>0)),'multiTuple20bitBuckets':int(np.sum(bcnt>1)),'crossNamespace20bitBuckets':int(np.sum(bybn>1)),'distinct32bitMixerIds':int(len(np.unique(tf)))},'gatePass':gate,'refinementParity':True,'sourceDiversityGate':bool(len(sourcecounts)>=2 and sourcecounts[1]>=30 and sourcecounts[0]<=.7*len(impact))}
pathlib.Path('result-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
