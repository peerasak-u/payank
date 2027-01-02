import numpy as np,json
c=json.load(open('../T372-wiki-train/consensus-aggregate.json'));assert c['gate']
x=np.fromfile('../T372-wiki-train/partial-positions-private.u32',dtype='<u4').reshape(-1,43);assert len(x)==c['kept'] and np.array_equal(x[:,0],x[:,1])
out=[]
for k in range(3):
 base=np.memmap(f'../T338-natural-train-extended/new-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 orig=np.memmap(f'../rebuild/fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 oldy=np.fromfile(f'../T341-combined-natural-nested/f{k}-soft.f32',dtype='<f4')
 oldw=np.fromfile(f'../T341-combined-natural-nested/f{k}-weights.f32',dtype='<f4')
 assert len(base)==len(orig)+34639==len(oldy)==len(oldw) and np.array_equal(base[:len(orig)],orig)
 rng=np.random.default_rng(37601+k);repeat=np.empty_like(x)
 for a in (0,1):
  ix=np.flatnonzero(x[:,0]==a);cand=np.flatnonzero(orig[:,0]==a)
  repeat[ix]=orig[rng.choice(cand,len(ix),replace=False)];repeat[ix,1]=a
 assert np.array_equal(x[:,:2],repeat[:,:2])
 for arm,mat in [('repeat',repeat),('new',x)]:np.concatenate([base,mat]).tofile(f'{arm}-f{k}-private.u32')
 p=np.mean(orig[:,0]);q=np.mean(x[:,0]);w=np.where(x[:,0]==1,p/q,(1-p)/(1-q)).astype('<f4')
 np.concatenate([oldy,x[:,0].astype('<f4')]).tofile(f'f{k}-soft.f32')
 np.concatenate([oldw,w]).tofile(f'f{k}-weights.f32')
 out.append({'fold':k,'originalPositions':len(orig),'previousNaturalPositions':34639,'wikiPositions':len(x),'oldSoftAndWeightsUnchanged':True,'matchedS':True,'originalCut':float(p),'wikiCut':float(q),'meanAppendWeight':float(w.mean())})
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
