import numpy as np,json,collections
P='../rebuild/'
M=np.memmap(P+'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
F=np.fromfile(P+'folds-private.u8',dtype=np.uint8)
mark=np.fromfile('../T277-long-gradient-oof/marks-private.u8',dtype=np.uint8)
R=json.load(open(P+'group-roots-private.json'));N=json.load(open(P+'row-counts-private.json'))
roots=np.repeat(np.array(R),N)
assert len(M)==len(F)==len(mark)==len(roots)
agg=[]
for fold in range(3):
 ix=np.flatnonzero(F!=fold)
 mat=np.memmap(P+f'fold{fold}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 assert np.array_equal(M[ix],mat)
 order=np.random.default_rng(28701+fold).permutation(len(ix))
 pos=collections.defaultdict(list);neg=collections.defaultdict(list)
 for j in order:
  z=mat[j];key=(int(z[2+23]),int(z[2+24]))
  if z[0]==1:pos[key].append(j)
  elif mark[ix[j]]:neg[key].append(j)
 pairs=[];identical=0;same_group=0
 for key,a in neg.items():
  if key not in pos:continue
  found=False
  for n in a:
   for p in pos[key]:
    if roots[ix[n]]==roots[ix[p]]:same_group+=1;continue
    if sorted(mat[n,2:33])==sorted(mat[p,2:33]):identical+=1;continue
    pairs.append((p,n));found=True;break
   if found:break
 a=np.array(pairs,dtype='<u4').reshape(-1,2)
 assert len(a)>0 and (mat[a[:,0],0]==1).all() and (mat[a[:,1],0]==0).all()
 assert (F[ix[a]]!=fold).all() and (roots[ix[a[:,0]]]!=roots[ix[a[:,1]]]).all() and len(np.unique(a[:,0]))==len(a)==len(np.unique(a[:,1]))
 a.tofile(f'fold{fold}-pairs-private.u32')
 agg.append(dict(fold=fold,pairs=len(a),trainPositions=len(ix),negKeys=len(neg),posKeys=len(pos),skippedIdentical=identical,skippedSameGroup=same_group))
open('pair-aggregate.json','w').write(json.dumps(agg,indent=2)+'\n');print(agg)
open('empty-pairs-private.u32','wb').close()
