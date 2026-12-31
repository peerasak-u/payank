import numpy as np,struct,os,json
p=np.load('t1.npz');q=np.load('t2-clean.npz')
for k in ['mask','gold','offsets','keys','sources']:
 assert np.array_equal(p[k],q[k]),k
src=sorted(set(p['sources']));idx=np.array([src.index(s) for s in p['sources']],np.int32)
fold=np.array([int(k[:2],16)%2 for k in p['keys']],np.int32)
with open('dpinput.bin','wb') as f:
 f.write(struct.pack('<ii',len(idx),len(p['z'])))
 for a in [p['offsets'].astype('<i4'),idx,fold,p['mask'].astype(np.uint8),p['gold'].astype(np.uint8),p['z'],q['z'],p['lens'],q['lens']]:
  a.tofile(f)
json.dump(src,open('dp-source.json','w'))
