import json, hashlib, numpy as np
from pathlib import Path
P=Path('../T449-duration-full-fit'); H=1<<20
def load(p):return json.loads(Path(p).read_text())
def chk(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for line in (P/'models-freeze-private.sha256').read_text().splitlines():
 h,n=line.split();assert chk(P/n)==h
a=np.memmap(P/'fit-matrix-private.u32','r',dtype='<u4') if False else np.memmap(P/'fit-matrix-private.u32',mode='r',dtype='<u4').reshape(-1,43)
y=np.fromfile(P/'fit-hard-private.f32',dtype='<f4');w=np.fromfile(P/'fit-weight-private.f32',dtype='<f4')
assert len(a)==len(y)==len(w)==55243 and np.array_equal(a[:,0],y) and np.all(np.isin(y,[0,1])) and np.all(w>0)
# Reconstruct matrix and weights against frozen original eligible FIT membership.
r=load('../T446-capacity-ceiling/rows-private.json');sel={v['i'] for v in r};assert len(sel)==1821 and len(set(v['root'] for v in r))==1610
m=load('../T440-signature-density-design/membership-private.json');assert sel<=set(m['fit'])
counts=load('../rebuild/row-counts-private.json');roots=load('../rebuild/group-roots-private.json')
retired=set(m['diagnostic'])|set(load('../T429-literal-view-consistency-design/membership-private.json')['diagnostic'])
for d in ['T413-bmes-teacher','T414-robust-bmes-teacher','T415-short-anchor-posterior','T416-block-router-teacher','T417-consistent-structured-distill-design']:
 for rec in load('../'+d+'/cert-split-private.json'):retired.update(rec['cert'])
assert not {roots[i] for i in retired}&{roots[i] for i in sel}
src=np.memmap('../T440-signature-density-design/fit-matrix-private.u32',mode='r',dtype='<u4').reshape(-1,43)
mark=np.fromfile('../T440-signature-density-design/fit-mark-private.u8',dtype='u1')
pos=out=0;marks=[]
for i in m['fit']:
 n=counts[i]
 if i in sel:
  assert np.array_equal(src[pos:pos+n],a[out:out+n]);out+=n;marks.append(mark[pos:pos+n])
 pos+=n
assert out==len(a) and pos==len(src)==len(mark)
v=(1+.5*np.concatenate(marks)).astype(np.float64)
for c in [0,1]:
 s=y==c;v[s]*=s.sum()/v[s].sum()
assert np.array_equal(w,v.astype('<f4'))
ids=(a[:,2:33]& (H-1)).astype(np.int64)
flat=ids.ravel();group=np.tile(np.arange(31)>=21,len(a));cnt=np.bincount(flat,minlength=H)
bc=np.bincount(flat[group],minlength=H);ac=cnt-bc
mixed=(ac>0)&(bc>0)
# Assign exactly the same B count within each bucket by sorting random within bucket.
# Only aggregate output; no sparse IDs leave process.
sort0=np.argsort(flat,kind='stable'); sorted_id=flat[sort0]; sorted_group=group[sort0]
assert np.array_equal(np.bincount(sorted_id[sorted_group],minlength=H),bc)
rng=np.random.default_rng(482010)
perms=[]
for j in range(16):
 order=np.lexsort((rng.random(len(flat)),flat))
 perm=np.zeros(len(flat),dtype=bool);perm[order]=sorted_group
 assert np.array_equal(np.bincount(flat[perm],minlength=H),bc)
 perms.append(perm)
records=[]
for seed in [6101,7103]:
 for ep in [4,16]:
  name=f'C-s{seed}-ep{ep}';raw=np.fromfile(P/(name+'.bin'),dtype='u1');c=load(P/(name+'.json'))
  assert len(raw)==H+8 and np.all(raw[8:]<8) and c['bits']==20 and c['threshold']==0
  q=raw[:8].view('i1').astype(np.int32)[raw[8:]]
  z=q[ids].sum(axis=1)*np.float32(c['scale'])+np.float32(c['bias'])
  g=(1/(1+np.exp(-np.clip(z,-15,15)))-y)*w
  gg=np.repeat(g,31);mass=float(np.abs(gg).sum())
  t=np.bincount(flat,weights=gg,minlength=H)
  A=np.bincount(flat[~group],weights=gg[~group],minlength=H)
  B=np.bincount(flat[group],weights=gg[group],minlength=H)
  assert np.allclose(A+B,t)
  absAB=float(np.abs(A).sum()+np.abs(B).sum());cross=absAB-float(np.abs(t).sum());within=mass-absAB;total=mass-float(np.abs(t).sum())
  assert min(cross,within,total)>=-1e-8 and abs(cross+within-total)<1e-7*mass
  slotabs=0
  for k in range(31):slotabs+=np.abs(np.bincount(ids[:,k],weights=g,minlength=H)).sum()
  null=[]
  for p in perms:
   s=np.bincount(flat[p],weights=gg[p],minlength=H)
   null.append(float((np.abs(s).sum()+np.abs(t-s).sum()-np.abs(t).sum())/mass))
  rec=dict(seed=seed,epoch=ep,occurrenceGradientMass=mass,interGroupFraction=cross/mass,intraGroupFraction=within/mass,allSlotCancellationFraction=(mass-slotabs)/mass,betweenSlotFraction=(slotabs-np.abs(t).sum())/mass,totalCancellationFraction=total/mass,sharedBucketGradientMassFraction=float(np.abs(gg[mixed[flat]]).sum()/mass),nullMean=float(np.mean(null)),nullMin=min(null),nullMax=max(null),ratioToNull=float(cross/mass/np.mean(null)))
  records.append(rec)
out=dict(scope='historical FIT only; no training, held or official data',positions=len(a),rows=len(sel),roots=len(set(v['root'] for v in r)),matrixAndWeightReconstructionExact=True,checkpointHashParity=True,groupCountsPreserved=True,permutations=16,records=records,passSignal=all(x['ratioToNull']>=1.25 and (x['epoch']==4 or x['interGroupFraction']>=.10) for x in records))
# ep4 prereg direction only, not 1.25 gate
out['passSignal']=all(x['ratioToNull']>1 if x['epoch']==4 else x['ratioToNull']>=1.25 and x['interGroupFraction']>=.10 for x in records)
Path('result-aggregate.json').open('x').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
