import numpy as np,pathlib,json,hashlib
P=pathlib.Path('../rebuild');D=pathlib.Path('../T278-nested-distill-oof');N=pathlib.Path('../T341-combined-natural-nested');T=pathlib.Path('../T338-natural-train-extended');G=pathlib.Path('../T277-long-gradient-oof')
M=np.memmap(P/'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);F=np.fromfile(P/'folds-private.u8',dtype='u1')
RF=np.asarray(json.load(open(P/'row-folds-private.json')));RN=np.asarray(json.load(open(P/'row-counts-private.json')));roots=json.load(open(P/'group-roots-private.json'));H=np.asarray([hashlib.sha256(('T378-half:'+str(r)).encode()).digest()[0]&1 for r in roots],dtype='u1');HH=np.repeat(H,RN)
assert len(M)==len(F)==len(HH)==324916 and np.array_equal(F,np.repeat(RF,RN))
groups={};assert all(groups.setdefault(r,(k,h))==(k,h) for r,k,h in zip(roots,RF,H))
mark=np.fromfile(G/'marks-private.u8',dtype='u1'); assert len(mark)==len(M) and set(mark)=={0,1}
x=np.concatenate([np.fromfile('../T330-natural-manual-short/partial-positions-private.u32',dtype='<u4').reshape(-1,43),np.fromfile(T/'partial-positions-private.u32',dtype='<u4').reshape(-1,43)],axis=0)
assert len(x)==34639 and np.array_equal(x[:,0],x[:,1])
sha=lambda b:hashlib.sha256(b).hexdigest()
def weights(i):
 y=M[i,0];w=1+.5*mark[i].astype(np.float64)
 for c in [0,1]:
  s=y==c;w[s]*=int(s.sum())/w[s].sum()
 w=w.astype('<f4')
 for c in [0,1]:assert abs(w[y==c].sum(dtype=np.float64)-sum(y==c))<.02
 return w
def nat_weights(y):
 p=np.mean(y);q=np.mean(x[:,0]);return np.where(x[:,0]==1,p/q,(1-p)/(1-q)).astype('<f4')
def scores(rawpath,cfgpath,i):
 raw=np.fromfile(rawpath,dtype=np.uint8);cfg=json.load(open(cfgpath));assert len(raw)==65541 and cfg['bits']==18
 lev=raw[:4].view(np.int8).astype(np.int32);q=np.zeros(1<<18,dtype=np.uint8)
 for n in range(4):q[n::4]=(raw[4:-1]>>(n*2))&3
 return lev[q[M[i,2:33]&((1<<18)-1)]].sum(axis=1)*cfg['scale']+cfg['bias']+.3
def soft(y,z):
 p=(1/(1+np.exp(-np.clip(z/2,-30,30)))).astype(np.float32)
 return (.8*y.astype(np.float32)+.2*p).astype('<f4')
out=[]
for k in range(3):
 i=np.flatnonzero(F!=k);j=np.flatnonzero(F==k);outer=np.memmap(P/f'fold{k}-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 assert np.array_equal(M[i],outer)
 oldw=weights(i);assert oldw.tobytes()==(G/f'fold{k}-weights-private.f32').read_bytes()
 fullmat=np.memmap(T/f'new-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43);assert np.array_equal(fullmat[:len(i)],M[i]) and np.array_equal(fullmat[len(i):],x)
 y=M[i,0];z=np.full(len(M),np.nan)
 for fit,score in [(a,b)for a in range(3)for b in range(3)if a!=b and a!=k and b!=k]:
  b=np.flatnonzero(F==score);s=D/f'outer{k}-inner{fit}-ep2'
  z[b]=scores(str(s)+'.bin',str(s)+'.json',b)
 assert np.isfinite(z[i]).all() and not np.isfinite(z[j]).any()
 so=soft(y,z[i]);assert so.tobytes()==(D/f'outer{k}-soft-private.f32').read_bytes()
 assert np.concatenate([so,x[:,0].astype('<f4')]).tobytes()==(N/f'f{k}-soft.f32').read_bytes()
 assert np.concatenate([oldw,nat_weights(y)]).tobytes()==(N/f'f{k}-weights.f32').read_bytes()
 # source-only inputs, same fixed natural suffix
 np.concatenate([M[j],x]).tofile(f'source{k}-matrix-private.u32')
 np.concatenate([weights(j),nat_weights(M[j,0])]).tofile(f'source{k}-weights-private.f32')
 halves=[]
 for h in range(2):
  b=np.flatnonzero((F==k)&(HH==h));assert len(b)>0
  M[b].tofile(f'source{k}-half{h}-private.u32')
  halves.append({'half':h,'positions':len(b),'roots':sum(v==(k,h) for v in groups.values())})
 out.append({'sourceFold':k,'oldPositions':len(j),'naturalPositions':len(x),'halves':halves,'outerFormulaParity':True,'sourceMatrixSHA':sha(np.concatenate([M[j],x]).tobytes())})
json.dump({'scope':'Train-only source matrix preparation. Outer ingredients formula bytes verified, no scores or predictions on held outer labels.','folds':out},open('prepare-aggregate.json','w'),indent=2);print(out)
