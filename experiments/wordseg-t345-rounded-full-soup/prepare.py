import numpy as np,json,pathlib,hashlib
P=pathlib.Path('../rebuild');A=pathlib.Path('../T330-natural-manual-short');B=pathlib.Path('../T338-natural-train-extended');T=next(pathlib.Path('..').glob('T341-*'));W=pathlib.Path('../T280-weighted-full')
M=np.memmap(P/'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
F=np.fromfile(P/'folds-private.u8',dtype=np.uint8)
base=np.fromfile(P/'crossfit-targets-private.f32',dtype='<f4')
oldWeights=np.fromfile(W/'weights-private.f32',dtype='<f4')
pins=json.load(open(W/'weight-aggregate.json'))
sha=lambda f:hashlib.sha256(pathlib.Path(f).read_bytes()).hexdigest()
assert len(M)==len(F)==len(base)==len(oldWeights)==324916
assert sha(P/'trusted-features-private.u32')==pins['matrixSha'] and sha(P/'crossfit-targets-private.f32')==pins['targetSha'] and sha(W/'weights-private.f32')==pins['weightsSha']
assert np.isfinite(base).all() and (base>=0).all() and (base<=1).all() and np.isfinite(oldWeights).all() and (oldWeights>0).all()
assert len(set(F))==3
a=np.fromfile(A/'partial-positions-private.u32',dtype='<u4').reshape(-1,43)
b=np.fromfile(B/'partial-positions-private.u32',dtype='<u4').reshape(-1,43)
assert len(a)==15264==json.load(open(A/'consensus-aggregate.json'))['kept'] and len(b)==19375==json.load(open(B/'consensus-aggregate.json'))['kept']
assert json.load(open(A/'consensus-aggregate.json'))['gate'] and json.load(open(B/'consensus-aggregate.json'))['gate']
x=np.concatenate((a,b),axis=0);assert len(x)==34639 and np.array_equal(x[:,0],x[:,1]) and set(x[:,0])=={0,1}
assert x[:,2:].max()<(1<<20)
foldChecks=[]
for k in (0,1,2):
 ix=np.flatnonzero(F!=k)
 bm=np.memmap(P/f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43);assert np.array_equal(bm,M[ix])
 nm=np.memmap(B/f'new-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 assert np.array_equal(nm[:len(ix)],bm) and np.array_equal(nm[len(ix):],x) and len(nm)==len(ix)+len(x)
 s=np.fromfile(T/f'f{k}-soft.f32',dtype='<f4');w=np.fromfile(T/f'f{k}-weights.f32',dtype='<f4')
 assert np.array_equal(s[:len(ix)],np.fromfile(f'../T278-nested-distill-oof/outer{k}-soft-private.f32',dtype='<f4'))
 assert np.array_equal(w[:len(ix)],np.fromfile(f'../T277-long-gradient-oof/fold{k}-weights-private.f32',dtype='<f4'))
 assert np.array_equal(s[len(ix):],x[:,0].astype('<f4'))
 p=float(bm[:,0].mean());q=float(x[:,0].mean());expected=np.where(x[:,0]==1,p/q,(1-p)/(1-q)).astype('<f4')
 assert np.array_equal(w[len(ix):],expected)
 foldChecks.append({'fold':k,'basePositions':len(bm),'appendPositions':len(x),'exactT341AppendRowOrderAndTargets':True,'exactT341AppendClassWeightRecipe':True})
# Full transfer uses the original full baseline artifacts already policy-matched, never outer gold.
p=float(M[:,0].mean());q=float(x[:,0].mean())
nw=np.where(x[:,0]==1,p/q,(1-p)/(1-q)).astype('<f4');assert abs(float(nw.sum(dtype=np.float64))/len(nw)-1)<1e-6
mat=np.concatenate([M,x]);y=np.concatenate([base,x[:,0].astype('<f4')]);w=np.concatenate([oldWeights,nw])
assert np.array_equal(mat[:len(M)],M) and np.array_equal(y[:len(M)],base) and np.array_equal(w[:len(M)],oldWeights)
mat.tofile('full-train-private.u32');y.tofile('full-soft-private.f32');w.tofile('full-weights-private.f32')
def rawrows(path):return [json.loads(l)for l in open(path,encoding='utf8') if l.strip()]
baseRows=rawrows(P/'v13-private.jsonl');aa=rawrows(A/'accepted-private.jsonl');bb=rawrows(B/'accepted-private.jsonl')
assert len(baseRows)==10698 and len(aa)==413 and len(bb)==595
allrows=baseRows+aa+bb
assert len({r['text']for r in allrows})==len(allrows)==11706 and all(r['partition']=='train' for r in allrows)
# Raw-only parity input; no gold evaluation or independent holdout content touched.
pathlib.Path('parity-raw-private.jsonl').write_text(''.join(json.dumps({'text':r['text']},ensure_ascii=False)+'\n'for r in allrows),encoding='utf8')
agg={'scope':'Full original base artifacts exact, append from vetted T330/T338 unchanged, no benchmark/independent held access','positions':len(mat),'basePositions':len(M),'T330Positions':len(a),'T338Positions':len(b),'newPositions':len(x),'baseCut':p,'appendCut':q,'cutWeight':p/q,'joinWeight':(1-p)/(1-q),'appendMeanWeight':float(nw.mean(dtype=np.float64)),'baseSoftUnchanged':True,'baseLongWeightsUnchanged':True,'sameT341AppendOrderHardAndPolicy':True,'foldChecks':foldChecks,'rawParityRows':len(allrows),'baseRows':len(baseRows),'T330Rows':len(aa),'T338Rows':len(bb)}
pathlib.Path('prepare-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n');print(agg)
