import numpy as np,json,pathlib
from scipy import sparse
from scipy.sparse.linalg import lsqr
P=pathlib.Path('../rebuild');S=pathlib.Path('../T314-active-source-hard')
M=np.memmap(P/'trusted-features-private.u32',mode='r',dtype='<u4').reshape(-1,43);F=np.fromfile(P/'folds-private.u8',dtype='u1');H=np.memmap('base-shape-private.u16',mode='r',dtype='<u2').reshape(-1,20);assert len(M)==len(F)==len(H)
D=2048;norm=1/np.sqrt(20);seeds=[6101,7103];out=[]
def margin(mat,w,cfg):
 # JS number multiplication + Math.fround, then offset .3 as JS double
 summ=w[mat[:,2:33]].sum(axis=1)
 return (summ.astype(np.float64)*cfg['scale']+cfg['bias']).astype('<f4').astype(np.float64)+.3
def design(f):
 n=len(f);return sparse.csr_matrix((np.full(n*20,norm,dtype=np.float64), (np.repeat(np.arange(n),20),f.reshape(-1))),shape=(n,D))
def desired(y,m):return np.clip(np.where(y>0,.35,-.35)-m,-.75,.75)
for s in seeds:
 ff=[]
 for k in range(3):
  # Immutable outer base and source alignment
  f=f'../T274-width-oof/b20-f{k}-s{s}-ep4';raw=np.fromfile(f+'.bin',dtype='u1');w=raw[:8].view('i1')[raw[8:]];cfg=json.load(open(f+'.json'))
  baseIdx=np.flatnonzero(F!=k);B=M[baseIdx];baseShapes=H[baseIdx]
  new=np.fromfile(S/f'new-hard-f{k}-private.u32',dtype='<u4').reshape(-1,43);newShapes=np.fromfile(f'new-f{k}-shape-private.u16',dtype='<u2').reshape(-1,20);assert len(new)==len(newShapes)
  bm=margin(B,w,cfg);nm=margin(new,w,cfg);uncertain=np.flatnonzero(np.abs(bm)<=.75);eligible=np.flatnonzero(np.abs(nm)<=.75)
  byKey={};rng=np.random.default_rng(32101+10007*k+s)
  def key(y,m):return int(y),int(m>0),int(abs(m)>.375)
  for j in uncertain:byKey.setdefault(key(B[j,0],bm[j]),[]).append(int(j))
  for q in byKey.values():rng.shuffle(q)
  a=[];r=[]
  for i in eligible:
   q=byKey.get(key(new[i,0],nm[i]),[])
   if q:a.append(i);r.append(q.pop())
  a=np.asarray(a,dtype=np.int64);r=np.asarray(r,dtype=np.int64)
  assert len(a)==len(r) and len(a)>0 and len(set(r))==len(r) and all(F[baseIdx[r]]!=k)
  assert all(key(new[i,0],nm[i])==key(B[j,0],bm[j]) for i,j in zip(a,r))
  rehearsal=np.setdiff1d(uncertain,r,assume_unique=True);assert len(rehearsal)>0
  R=design(baseShapes[rehearsal]);Rg=R*np.sqrt(5/len(rehearsal));ridge=sparse.eye(D,format='csr')*np.sqrt(.01)
  arms=[]
  for arm,x,y,z in [('repeat',baseShapes[r],B[r,0],bm[r]),('new',newShapes[a],new[a,0],nm[a])]:
   A=design(x);target=desired(y,z);Z=sparse.vstack([A/np.sqrt(len(a)),Rg,ridge],format='csr');b=np.concatenate([target/np.sqrt(len(a)),np.zeros(len(rehearsal)+D)])
   sol=lsqr(Z,b,atol=1e-7,btol=1e-7,iter_lim=300);coef=sol[0];assert sol[1] in (1,2) and np.isfinite(coef).all()
   scale=np.float32(max(np.max(np.abs(coef))/127,1e-12));q=np.clip(np.round(coef/scale),-127,127).astype('i1');decoded=(q.astype('f4')*scale).astype(np.float64)
   path=pathlib.Path(f'{arm}-f{k}-s{s}-weights-private.bin');path.write_bytes(scale.tobytes()+q.tobytes());assert path.stat().st_size==2052
   ar=A@decoded;rr=R@decoded
   arms.append({'arm':arm,'nMatched':len(a),'cuts':int(y.sum()),'baseCorrect':int(((z>0)==(y>0)).sum()),'meanAbsTarget':float(np.mean(np.abs(target))),'activeRMSE':float(np.sqrt(np.mean((ar-target)**2))),'rehearsalRMSE':float(np.sqrt(np.mean(rr**2))),'maxRehearsalAbs':float(np.max(np.abs(rr))),'iterations':sol[2],'coeffBytes':path.stat().st_size,'nonzeroCodes':int((q!=0).sum())})
  ff.append({'seed':s,'fold':k,'outerComplementOnly':True,'accepted':len(new),'eligible':len(eligible),'matched':len(a),'unmatched':len(eligible)-len(a),'sameLabelSignAndBin':True,'rehearsalPositions':len(rehearsal),'arms':arms})
 out.append(ff)
open('fit-aggregate.json','w').write(json.dumps({'seeds':seeds,'fits':out},indent=2)+'\n');print([(s,[(r['eligible'],r['matched'],r['rehearsalPositions'])for r in x])for s,x in zip(seeds,out)])
