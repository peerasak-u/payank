import numpy as np,json,hashlib
from pathlib import Path
J=lambda p:json.load(open(p))
p=Path('../T465-user-requested-frozen-benchmark')
old=55243;new=15481;N=old+new
m=np.fromfile(p/'fit-matrix-private.u32',dtype='<u4').reshape(N,43)
y=np.fromfile(p/'fit-hard-private.f32',dtype='<f4')
assert len(y)==N and np.all(m[old:,1]==0xffffffff) and np.all(y[old:]==m[old:,0])
base=Path('../T340-natural-distill-frozen');manifest=J(base/'model-manifest.json');assert manifest['bytes']==84435
for f in manifest['files']:
 b=(base/'packages/b20-6101-ep4'/f['path']).read_bytes();assert len(b)==f['bytes']and hashlib.sha256(b).hexdigest()==f['sha256']
raw=np.fromfile(base/'b20-6101-ep4.bin',dtype=np.uint8);lev=raw[:8].view(np.int8);assert len(raw)==(1<<20)+8 and raw[8:].max()<8
w=lev[raw[8:]];cfg=J(base/'packages/b20-6101-ep4/result.json')
# Use native runtime integer sum, then Float32 cast matching runtime.
logit=(w[m[:old,2:33]].sum(axis=1,dtype=np.int32)*cfg['scale']+cfg['bias']).astype(np.float32)
t=(1/(1+np.exp(-logit.astype(np.float64)))).astype('<f4')
# Fixed deterministic class-unconditioned replay (new label count same).
rng=np.random.default_rng(47001);repeat=rng.integers(0,new,size=old)
for name,x,z in [('H',np.concatenate([m[old:],m[old:][repeat]]),np.concatenate([y[old:],y[old:][repeat]])),('A',np.concatenate([m[old:],m[:old]]),np.concatenate([y[old:],t]))]:
 assert len(x)==len(z)==N
 x.astype('<u4').tofile(name+'-matrix-private.u32');z.astype('<f4').tofile(name+'-target-private.f32')
np.ones(N,dtype='<f4').tofile('unit-weight-private.f32')
print(json.dumps({'oldAnchors':old,'newHard':new,'perEpoch':N,'baseManifestVerified':True,'oldTeacherMean':float(t.mean()),'repeatUnique':int(np.unique(repeat).size)}))
