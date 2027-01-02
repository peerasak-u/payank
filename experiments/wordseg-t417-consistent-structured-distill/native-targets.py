import json,numpy as np,pathlib
P=pathlib.Path('.')
source=[np.fromfile(f'source{j}-matrix-private.u32',dtype='<u4').reshape(-1,43)for j in range(3)]
marks=[np.fromfile(f'source{j}-marks-private.u8',dtype='u1')for j in range(3)]
info=json.load(open('source-fit-rows-private.json'));sel=json.load(open('selection-aggregate.json'));assert sel['pass']
def load(j):
 b=np.fromfile(f'native-s{j}-ep2.bin',dtype='u1');assert len(b)==65541
 levels=b[:4].view('i1').astype('i4');q=np.zeros(1<<18,dtype='u1')
 for n in range(4):q[n::4]=(b[4:-1]>>(n*2))&3
 cfg=json.load(open(f'native-s{j}-ep2.json'));assert cfg['bits']==18
 return levels[q],cfg
models=[load(j)for j in range(3)]
reports=[]
for k in range(3):
 parts=[];prob=[];m=[];pos=[0,0,0];rest=[i for i in range(3)if i!=k]
 for r in info:
  j=r['fold'];n=r['count'];begin=pos[j];pos[j]+=n
  if j==k:continue
  fit=next(x for x in rest if x!=j);x=source[j][begin:begin+n];a,cfg=models[fit]
  z=a[x[:,2:33]&((1<<18)-1)].sum(axis=1)*cfg['scale']+cfg['bias']+.3
  prob.append((1/(1+np.exp(-np.clip(z/2,-30,30)))).astype('f4'));parts.append(x);m.append(marks[j][begin:begin+n])
 assert pos==[len(v)for v in source]
 X=np.concatenate(parts);M=np.fromfile(f'outer{k}-matrix-private.u32',dtype='<u4').reshape(-1,43);assert np.array_equal(X,M)
 y=X[:,0].astype('f4');orig=np.fromfile(f'outer{k}-D-private.f32',dtype='<f4');assert np.array_equal(y,orig)
 w=1+.5*np.concatenate(m).astype('f8')
 for c in [0,1]:
  hit=y==c;w[hit]*=int(hit.sum())/w[hit].sum()
 w=w.astype('f4');actual=np.fromfile(f'outer{k}-weight-private.f32',dtype='<f4');assert np.array_equal(w,actual)
 p=np.concatenate(prob);soft=(.8*y+.2*p).astype('<f4');assert np.isfinite(soft).all();soft.tofile(f'outer{k}-N-private.f32')
 reports.append({'outer':k,'positions':len(y),'matrixExact':True,'weightsExact':True,'nativeNestedSoft':True})
json.dump({'pass':True,'reports':reports},open('native-target-aggregate.json','x'),indent=2)
