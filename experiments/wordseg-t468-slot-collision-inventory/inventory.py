import numpy as np,json
p='../T449-duration-full-fit/fit-matrix-private.u32'
mat=np.memmap(p,dtype='<u4',mode='r').reshape(-1,43)
assert mat.shape==(55243,43)
X=np.asarray(mat[:,2:33]);assert X.max()<1<<20
N=X.shape[0];H=1<<20
def mix(x):
 x=x.copy().astype(np.uint32);x^=x>>16;x*=np.uint32(0x7feb352d);x^=x>>15;x*=np.uint32(0x846ca68b);x^=x>>16
 return x
def audit(a):
 occ=np.bincount(a.ravel(),minlength=H);owner=np.zeros(H,np.uint8);slots=[]
 for j in range(a.shape[1]):
  u=np.unique(a[:,j]);owner[u]+=1;slots.append(len(u))
 multi=owner>1
 return {'activeIds':int((owner>0).sum()),'slotPairs':sum(slots),'crossSlotIds':int(multi.sum()),'collidedOccurrences':int(occ[multi].sum()),'occurrenceFraction':float(occ[multi].sum()/a.size),'bySlotUnique':slots,'slotOccurrenceCollision':[float(multi[a[:,j]].mean())for j in range(a.shape[1])]}
base=audit(X)
slot=np.arange(31,dtype=np.uint32)[None,:]
remap=mix(X^((slot+1)*np.uint32(0x9e3779b9)))&np.uint32(H-1)
part=(remap&np.uint32((1<<19)-1))|np.where(slot>=21,np.uint32(1<<19),np.uint32(0))
cases={'base':base,'slotRemap':audit(remap),'twoPartitions':audit(part)}
qual=base['occurrenceFraction']>=.01 and any(z['occurrenceFraction']<=.75*base['occurrenceFraction'] and z['activeIds']<=2*base['activeIds']for k,z in cases.items()if k!='base')
r={'scope':'FIT-only feature ID collision statistics; label columns excluded','rows':N,'slots':31,'totalTableSize':H,'cases':cases,'worthActualTrial':qual}
json.dump(r,open('inventory-aggregate.json','x'),indent=2);print({k:{a:v[a]for a in ['activeIds','slotPairs','crossSlotIds','occurrenceFraction']}for k,v in cases.items()},qual)
