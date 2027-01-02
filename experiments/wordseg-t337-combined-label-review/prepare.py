import numpy as np,json,collections,pathlib
P='../rebuild/'
M=np.memmap(P+'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);F=np.fromfile(P+'folds-private.u8',dtype=np.uint8)
a=json.load(open('../T303-v16-oof/corrections-private.json'));b=json.load(open('../T336-wiki-reviewed-label-patch/corrections-private.json'))
assert len(a)==114 and len(b)==49 and len({r['index']for r in a})==114 and len({r['index']for r in b})==49
assert all(r['old']==0 and r['new']==1 for r in b)
old={r['index']:r for r in a};new={r['index']:r for r in b};overlap=set(old)&set(new);assert len(overlap)==2
keys=['index','fold','row','old','new']
for j in overlap:assert all(old[j][k]==new[j][k]for k in keys)
q=[]
for j in sorted(set(old)|set(new)):
 x=(old.get(j) or new[j]);r={k:x[k]for k in keys}
 r['reviewSources']=['T303-v16']*(j in old)+['T336-Wiki']*(j in new)
 if j in new:r['wikiTargetUTF16']=new[j]['targetUTF16']
 assert F[j]==r['fold'] and M[j,0]==r['old'] and r['new']!=r['old'] and r['new'] in (0,1)
 q.append(r)
assert len(q)==161
pathlib.Path('combined-corrections-private.json').write_text(json.dumps(q,indent=2)+'\n')
RN=np.asarray(json.load(open(P+'row-counts-private.json')),dtype=np.int64);ends=np.cumsum(RN);RF=np.asarray(json.load(open(P+'row-folds-private.json')))
for r in q:
 row=int(np.searchsorted(ends,r['index'],side='right'));assert row==r['row'] and RF[row]==r['fold']
agg=[]
for k in range(3):
 ix=np.flatnonzero(F!=k);base=np.memmap(P+f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43);assert np.array_equal(base,M[ix])
 target=np.fromfile(f'../T274-width-oof/train{k}-hard.f32',dtype='<f4');assert np.array_equal(target,base[:,0])
 patched=np.array(base);lookup={int(x):i for i,x in enumerate(ix)}
 n=0;counts=collections.Counter()
 for r in q:
  j=r['index']
  if F[j]==k:assert j not in lookup;continue
  assert patched[lookup[j],0]==r['old']
  patched[lookup[j],0]=r['new'];n+=1
  counts[f"{r['old']}to{r['new']}"]+=1
 assert np.array_equal(base[:,1:],patched[:,1:]) and int((base[:,0]!=patched[:,0]).sum())==n
 patched.tofile(f'corrected-f{k}-private.u32');np.array(patched[:,0],dtype='<f4').tofile(f'corrected-f{k}-hard-private.f32')
 agg.append(dict(fold=k,positions=len(patched),modifiedS=n,changes=dict(counts),otherColsIdentical=True,outerExcluded=True))
out={'v16Count':len(a),'wikiCount':len(b),'overlapIdentical':len(overlap),'conflicts':0,'uniqueCorrections':len(q),'oldToNewCounts':dict(collections.Counter(f"{r['old']}to{r['new']}"for r in q)),'rowFoldIndexAlignment':True,'outerComplements':agg}
pathlib.Path('prepare-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
