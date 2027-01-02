import numpy as np,json,hashlib
from pathlib import Path
P=Path('.');H=1<<20
cfg=json.load(open('../T340-natural-distill-frozen/packages/b20-6101-ep4/result.json'))
scale=cfg['scale'];bias=cfg['bias'];threshold=cfg['threshold']
raw=np.fromfile('../T340-natural-distill-frozen/b20-6101-ep4.bin',dtype=np.uint8);lev=raw[:8].view(np.int8).astype(np.int16);base=raw[8:].copy();w=lev[base]
old=np.fromfile('old-legal-private.u32',dtype='<u4').reshape(-1,31)
m=np.memmap('../T465-user-requested-frozen-benchmark/fit-matrix-private.u32',mode='r',dtype='<u4').reshape(70724,43)
assert np.all(m[55243:,1]==0xffffffff)
new=np.asarray(m[55243:,2:33]);y=np.asarray(m[55243:,0],dtype=np.float64);assert len(y)==15481 and set(np.unique(y))=={0,1}
def inv(a):
 flat=a.ravel();order=np.argsort(flat,kind='stable');starts=np.concatenate(([0],np.cumsum(np.bincount(flat,minlength=H),dtype=np.int64)));return order//31,starts
oo,os=inv(old);no,ns=inv(new)
def incidence(order,starts,k):
 return np.unique(order[starts[k]:starts[k+1]],return_counts=True)
def margin(s): return (s.astype(np.float64)*scale+bias).astype(np.float32)
def decision(s):return margin(s)>threshold
def losses(s,yy):
 z=margin(s).astype(np.float64);return np.logaddexp(0,z)-yy*z
ob=w[old].sum(1,dtype=np.int32);nb=w[new].sum(1,dtype=np.int32);od=decision(ob);nloss=losses(nb,y).sum()
results={}
for seed in [6101,7103]:
 candidate=np.fromfile(f'../T470-warm-anchor-preservation/A-s{seed}-ep4.bin',dtype=np.uint8)
 assert len(candidate)==H+8 and np.array_equal(candidate[:8],raw[:8])
 q=candidate[8:];changes=np.flatnonzero(q!=base);sc=[];no_new=0
 for k in changes:
  ri,count=incidence(no,ns,k)
  if not ri.size:no_new+=1;continue
  delta=int(lev[q[k]]-w[k]); improvement=float(np.sum(losses(nb[ri],y[ri])-losses(nb[ri]+count*delta,y[ri])))
  sc.append((-improvement,int(k)))
 sc.sort();now=base.copy();o=ob.copy();n=nb.copy();accepted=0;rej={'noNew':no_new,'protectOld':0,'noNewLossBenefit':0}
 for _,k in sc:
  d=int(lev[q[k]]-w[k]);ri,ct=incidence(oo,os,k)
  if ri.size and not np.array_equal(decision(o[ri]+ct*d),od[ri]):rej['protectOld']+=1;continue
  ri2,ct2=incidence(no,ns,k);gain=float(np.sum(losses(n[ri2],y[ri2])-losses(n[ri2]+ct2*d,y[ri2])))
  if not gain>1e-10:rej['noNewLossBenefit']+=1;continue
  now[k]=q[k];o[ri]+=ct*d;n[ri2]+=ct2*d;accepted+=1
 assert np.array_equal(o,lev[now][old].sum(1,dtype=np.int32)) and np.array_equal(n,lev[now][new].sum(1,dtype=np.int32)) and np.array_equal(decision(o),od)
 assert accepted+sum(rej.values())==len(changes)
 name=f'M-s{seed}-ep4';np.concatenate([raw[:8],now]).astype(np.uint8).tofile(name+'.bin')
 json.dump({'scale':scale,'bias':bias,'threshold':0,'bits':20},open(name+'.json','x'))
 results[str(seed)]={'proposed':len(changes),'accepted':accepted,'rejected':rej,'exactOldDecisions':True,'oldLegal':len(old),'newLossBefore':float(nloss),'newLossAfter':float(losses(n,y).sum())}
 print(seed,results[str(seed)],flush=True)
json.dump(results,open('merge-aggregate.json','x'),indent=2)
