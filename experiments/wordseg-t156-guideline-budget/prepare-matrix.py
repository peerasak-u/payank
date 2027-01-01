import numpy as np,pathlib,json,hashlib
p=pathlib.Path('trusted-features-private.u32');q=pathlib.Path('../payank-t122-active-distill/trusted-features-private.u32')
a=np.memmap(p,dtype='<u4',mode='r').reshape(-1,43);b=np.memmap(q,dtype='<u4',mode='r').reshape(-1,43)
assert len(a)==json.load(open('../payank-t155-guideline-data/gate-aggregate.json'))['trusted']
assert b.shape==(324916,43) and len(a)>0 and np.all(a[:,1]<=a[:,0])
assert hashlib.sha256(q.read_bytes()).hexdigest()==json.load(open('preregister.json'))['baselineFeatureSHA256']
g=np.random.default_rng(1550);idx=[];counts={}
for s,l in [(0,0),(1,0),(1,1)]:
 n=int(np.sum((a[:,0]==s)&(a[:,1]==l)));pool=np.flatnonzero((b[:,0]==s)&(b[:,1]==l));idx.extend(g.choice(pool,n,replace=False));counts[f'{s}{l}']=n
idx=np.array(idx);g.shuffle(idx);repeat=b[idx]
assert len(a)==len(repeat);assert all(int(np.sum(a[:,k]))==int(np.sum(repeat[:,k]))for k in [0,1])
for fn,extra in [('repeat-private.u32',repeat),('new-private.u32',a)]:
 with open(fn,'wb')as f:b.tofile(f);extra.tofile(f)
out={'baselinePositions':len(b),'extraPositions':len(a),'totalMatchedPositions':len(a)+len(b),'labelStrata':counts,'newSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'matrixHashes':{k:hashlib.sha256(pathlib.Path(k).read_bytes()).hexdigest()for k in ['repeat-private.u32','new-private.u32']}}
pathlib.Path('matrix-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
