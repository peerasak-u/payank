import numpy as np, pathlib as P, json, hashlib
root=P.Path.cwd()
base=root.parent/'payank-t170-social-budget/new-private.u32'
oof=root.parent/'payank-t184-crossfit-distill/crossfit-targets-private.f32'
def sha(x):return hashlib.sha256(x.read_bytes()).hexdigest()
assert sha(base)=='b88551e1546fff3956e0ce5f3811135c2c546baeb0cb23a5fffc29f18148d497'
assert sha(oof)=='e75fb6a0abb255ce078694ca8b7d9f260e9faa2479bd409279ee93733110114b'
gate=json.loads((root.parent/'payank-t186-new-natural/gate-aggregate.json').read_text())
f=json.loads((root/'feature-aggregate.json').read_text())
a=np.memmap(root/'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
b=np.memmap(base,dtype='<u4',mode='r').reshape(-1,43)
t=np.memmap(oof,dtype='<f4',mode='r')
assert b.shape==(375138,43) and t.shape==(375138,) and len(a)==f['positions'] and np.all(a[:,1]<=a[:,0])
out={'baselinePositions':len(b),'technicalPositions':len(a),'gateSHA256':sha(root.parent/'payank-t186-new-natural/gate-aggregate.json'),'featureSHA256':sha(root/'trusted-features-private.u32'),'matrixPrefixSHA256':sha(base),'targetPrefixSHA256':sha(oof)}
if len(a)<500:
 out['status']='insufficient (<500 trusted legal feature positions), no training';(root/'matrix-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out);raise SystemExit(42)
g=np.random.default_rng(1890);ix=[];counts={}
for s,l in [(0,0),(1,0),(1,1)]:
 n=int(np.sum((a[:,0]==s)&(a[:,1]==l)));pool=np.flatnonzero((b[:,0]==s)&(b[:,1]==l));ix.extend(g.choice(pool,n,replace=False));counts[f'{s}{l}']=n
ix=np.array(ix);g.shuffle(ix);rep=b[ix]
assert len(rep)==len(a)
assert all(np.sum(a[:,j])==np.sum(rep[:,j]) for j in [0,1])
hashes={}
for name,extra in [('new',a),('repeat',rep)]:
 m=root/(name+'-private.u32');target=root/(name+'-targets-private.f32')
 with m.open('wb')as f:b.tofile(f);extra.tofile(f)
 with target.open('wb')as f:t.tofile(f);extra[:,0].astype('<f4').tofile(f)
 assert hashlib.sha256(m.read_bytes()[:base.stat().st_size]).hexdigest()==sha(base)
 assert hashlib.sha256(target.read_bytes()[:oof.stat().st_size]).hexdigest()==sha(oof)
 hashes[name]={'matrixSHA256':sha(m),'targetSHA256':sha(target)}
out.update(status='ready',totalPositions=len(b)+len(a),updatesPerArm=4*(len(b)+len(a)),labelStrata=counts,hashes=hashes)
(root/'matrix-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
