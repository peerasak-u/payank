import hashlib,pathlib,json,numpy as np
T=pathlib.Path('../payank-t184-crossfit-distill')
m=np.memmap('../payank-t170-social-budget/new-private.u32',dtype='<u4',mode='r').reshape(-1,43)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
f=np.fromfile(T/'folds-private.u8',dtype=np.uint8);assert len(f)==357594
agg=json.load(open(T/'fold-aggregate.json'));assert sha(T/'folds-private.u8')==agg['foldSHA256'];assert sha(pathlib.Path('../payank-t170-social-budget/new-private.u32'))==agg['matrixSHA256']
old=json.load(open(T/'target-aggregate.json'))
for k in range(3):
 p=T/f'fold{k}-train-private.u32';ix=np.flatnonzero(f!=k);a=np.memmap(p,dtype='<u4',mode='r').reshape(-1,43)
 assert len(a)==len(ix) and np.array_equal(a,m[ix]) and sha(p)==old['folds'][k]['trainMatrixSHA256']
 np.asarray(a[:,0],dtype='<f4').tofile(f'fold{k}-hard-private.f32')
