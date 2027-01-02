import numpy as np,pathlib,json,hashlib
P=pathlib.Path('../rebuild');M=np.memmap(P/'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);F=np.fromfile(P/'folds-private.u8',dtype='u1');RN=np.asarray(json.load(open(P/'row-counts-private.json')));roots=json.load(open(P/'group-roots-private.json'));H=np.asarray([hashlib.sha256(('T378-half:'+str(r)).encode()).digest()[0]&1 for r in roots],dtype='u1');HH=np.repeat(H,RN)
out=[]
for k in range(3):
 j=np.flatnonzero(F==k);z=np.full(len(M),np.nan)
 for fit,score in [(0,1),(1,0)]:
  i=np.flatnonzero((F==k)&(HH==score));tr=np.flatnonzero((F==k)&(HH==fit))
  assert not np.intersect1d(i,tr).size and np.array_equal(M[tr],np.fromfile(f'source{k}-half{fit}-private.u32',dtype='<u4').reshape(-1,43))
  stem=f'source{k}-h{fit}-teacher-ep2';raw=np.fromfile(stem+'.bin',dtype=np.uint8);cfg=json.load(open(stem+'.json'));assert len(raw)==65541 and cfg['bits']==18
  levels=raw[:4].view(np.int8).astype(np.int32);q=np.zeros(1<<18,dtype=np.uint8)
  for n in range(4):q[n::4]=(raw[4:-1]>>(n*2))&3
  z[i]=levels[q[M[i,2:33]&((1<<18)-1)]].sum(axis=1)*cfg['scale']+cfg['bias']+.3
 assert np.isfinite(z[j]).all() and not np.isfinite(z[F!=k]).any()
 prob=(1/(1+np.exp(-np.clip(z[j]/2,-30,30)))).astype(np.float32)
 soft=(.8*M[j,0].astype(np.float32)+.2*prob).astype('<f4')
 src=np.memmap(f'source{k}-matrix-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 assert np.array_equal(src[:len(j)],M[j]) and len(src)-len(j)==34639
 y=np.concatenate([soft,src[len(j):,0].astype('<f4')]);y.tofile(f'source{k}-soft-private.f32')
 out.append({'sourceFold':k,'sourcePositions':len(j),'naturalPositions':len(y)-len(j),'crossfitTeacherHalfLeakage':0,'targetSHA':hashlib.sha256(y.tobytes()).hexdigest()})
json.dump(out,open('target-aggregate.json','w'),indent=2);print(out)
