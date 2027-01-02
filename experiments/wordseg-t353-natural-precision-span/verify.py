import numpy as np,json,pathlib
P=pathlib.Path('..');out=[]
for k in range(3):
 old=np.memmap(P/f'rebuild/fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 new=np.memmap(P/f'T338-natural-train-extended/new-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 base=np.fromfile(P/f'T278-nested-distill-oof/outer{k}-soft-private.f32',dtype='<f4')
 basew=np.fromfile(P/f'T277-long-gradient-oof/fold{k}-weights-private.f32',dtype='<f4')
 soft=np.fromfile(P/f'T341-combined-natural-nested/f{k}-soft.f32',dtype='<f4');w=np.fromfile(P/f'T341-combined-natural-nested/f{k}-weights.f32',dtype='<f4')
 spans=np.fromfile(P/f'T289-balanced-span-hardness/fold{k}-spans-private.u32',dtype='<u4')
 assert len(new)-len(old)==34639 and np.array_equal(old,new[:len(old)]) and np.array_equal(soft[:len(old)],base) and np.array_equal(w[:len(old)],basew) and np.array_equal(soft[len(old):],new[len(old):,0]) and len(w)==len(soft)==len(new)
 pos=n=0
 while pos<len(spans):
  m=int(spans[pos]); assert m>0 and pos+1+m<=len(spans)
  z=spans[pos+1:pos+1+m];assert z.max()<len(old);pos+=1+m;n+=1
 assert pos==len(spans)
 neg=np.fromfile(P/f'T351-precision-span-pairs/fold{k}-negative-private.u32',dtype='<u4')
 off=count=matched=0
 while off<len(neg):
  m=int(neg[off]);assert off+1+m<=len(neg)
  z=neg[off+1:off+1+m];assert not m or (z>>1).max()<len(old)
  off+=1+m;count+=1;matched+=bool(m)
 assert count==n and off==len(neg)
 out.append({'matchedOldPairs':matched,'fold':k,'oldPositions':len(old),'appendPositions':len(new)-len(old),'wholeOldPrefixExact':True,'unchangedTargetsAndWeights':True,'oldOnlySpans':n})
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
