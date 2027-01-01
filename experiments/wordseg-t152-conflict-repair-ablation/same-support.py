import numpy as np,json,hashlib,pathlib
p=pathlib.Path('trusted-features-private.u32');q=pathlib.Path('../payank-t122-active-distill/trusted-features-private.u32')
a=np.memmap(p,dtype='<u4',mode='r').reshape(-1,43);b=np.memmap(q,dtype='<u4',mode='r').reshape(-1,43)
assert a.shape==b.shape==(324916,43)
assert np.array_equal(a[:,2:],b[:,2:]);assert np.all(a[:,1]<=a[:,0])
s=int(np.count_nonzero(a[:,0]!=b[:,0]));l=int(np.count_nonzero(a[:,1]!=b[:,1]))
g=json.load(open('../payank-t150-context-review/gate-aggregate.json'))
assert s==g['shortChanges'] and l==g['longChanges'],(s,l,g['shortChanges'],g['longChanges'])
out={'positions':len(a),'featuresIdentical':True,'shortChanged':s,'longChanged':l,'controlSha256':hashlib.sha256(q.read_bytes()).hexdigest(),'correctedSha256':hashlib.sha256(p.read_bytes()).hexdigest()}
pathlib.Path('same-support-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
