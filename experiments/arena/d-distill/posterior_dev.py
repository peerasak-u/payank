import ctypes,numpy as np,json
from pathlib import Path
p=np.load('t1.npz');q=np.load('t2-clean.npz')
for k in ['mask','gold','offsets','keys','sources']: assert np.array_equal(p[k],q[k]),k
c=ctypes.CDLL(str(Path('posterior.so').resolve())).posterior
fp=np.ctypeslib.ndpointer(np.float32,flags='C_CONTIGUOUS');bp=np.ctypeslib.ndpointer(np.uint8,flags='C_CONTIGUOUS')
c.argtypes=[ctypes.c_int,fp,fp,bp,ctypes.c_float,ctypes.c_float,ctypes.c_float,fp];c.restype=ctypes.c_int
off=p['offsets'];src=p['sources'];mask=p['mask'];gold=p['gold'];fold=np.array([int(k[:2],16)%2 for k in p['keys']]);uniq=sorted(set(src)); grp=np.array([uniq.index(x) for x in src]); au=np.array([x.startswith(('authored','contrast','dual')) for x in uniq])
def score(z,th,k):
 counts=np.zeros((len(uniq),3),np.int64)
 for i,(a,b) in enumerate(zip(off[:-1],off[1:])):
  if fold[i]!=k:continue
  pr=(z[a:b]>th)&mask[a:b];pr[0]=1;g=gold[a:b]
  pc=np.where(pr)[0];gc=np.where(g)[0];P=set(zip(pc,np.r_[pc[1:],b-a]));G=set(zip(gc,np.r_[gc[1:],b-a]))
  counts[grp[i]]+=(len(P),len(G),len(P&G))
 vals=2*counts[:,2]/(counts[:,0]+counts[:,1])
 return [float(.5*vals[au].mean()+.5*vals[~au].mean()),float(vals[~au].mean()),float(vals[au].mean())]
rows=[]
for name,w,alpha,bias in [('T1',1.,1.,-1.),('T2',0.,.25,0.),('mix',.75,1.,0.)]:
 zz=np.asarray(w*p['z']+(1-w)*q['z'],np.float32);lp=np.asarray(w*p['lens']+(1-w)*q['lens'],np.float32)
 for temp in [.5,1.,1.5,2.]:
  z=np.zeros_like(zz)
  for a,b in zip(off[:-1],off[1:]):
   assert c(b-a,zz[a:b],lp[a:b],np.asarray(mask[a:b],np.uint8),alpha,bias,temp,z[a:b])==0
  for th in [-.6,-.3,0.,.3,.6]:
   rows.append({'name':name,'wT1':w,'alpha':alpha,'edgeThreshold':bias,'temperature':temp,'marginalThreshold':th,'fit':score(z,th,0),'eval':score(z,th,1)})
out={}
for name in ['T1','T2','mix','all']:
 r=max((r for r in rows if name=='all' or r['name']==name),key=lambda r:r['fit'][0]);out[name]=r
json.dump({'selected':out,'all':rows,'checkpoints':[str(p['checkpoint']),str(q['checkpoint'])]},open('posterior-report.json','w'),indent=2)
print(json.dumps(out,indent=2))
