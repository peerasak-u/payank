"""Repair existing anchor positions without duplicating training rows. Matched active / random / combined."""
import pathlib,os,json,numpy as np,shutil
P=pathlib.Path(__file__).resolve().parent;W=P.parent;C=W/'payank-t26-cache';T=W/'payank-t55-mixed-teacher/packages/web-trim';X=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);A=np.memmap(P/'repair-positions-private.u32',dtype='<u4',mode='r').reshape(-1,6)
raw=(T/'weights.bin').read_bytes();levels=np.frombuffer(raw,dtype='i1',count=4).astype(np.float32);pack=np.frombuffer(raw,dtype='u1',offset=4);ix=np.arange(1<<20,dtype=np.uint32);w=levels[(pack[ix>>2]>>((ix&3)*2))&3];cfg=json.loads((T/'result.json').read_text());bias=cfg['bias']-cfg['threshold'];scale=cfg['scale']
sig=lambda q:1/(1+np.exp(-np.clip(q,-20,20)));sums=lambda z:w[z[:,3:44]].sum(1,dtype=np.float32)
f=P/'anchor-private.f32'
with f.open('wb')as o:
 for k in range(0,len(X),32768):
  a=sums(X[k:k+32768]);m=a*scale+bias;p=sig(m);o.write(np.column_stack([a,.15+3*p*(1-p)]).astype('<f4').tobytes())
meta={'scope':'Exact T55 raw-sum anchors on prior train. Correct only selected independently agreed old weak-label/model disagreements in-place. If model currently predicts correct, keep original margin; no duplicated features. Group controls by active versus random, same scale.', 'basePositions':len(X),'variants':[]}
for name,sel in [('active',A[:,3]==1),('random',A[:,3]==0),('all',np.ones(len(A),dtype=bool))]:
 z=A[sel];idx=z[:,0];s=z[:,1];l=z[:,2];a=sums(X[idx]);m=a*scale+bias;wrong=(m>0)!=s;goal=np.where(s>0,.35,-.35);step=np.where(wrong,np.clip(goal-m,-1.8,1.8),0.);step=np.where(s!=l,step*.35,step)
 for strength in (3.,10.):
  dest=P/f'{name}-{strength:g}-private.f32';shutil.copyfile(f,dest);v=np.memmap(dest,dtype='<f4',mode='r+',shape=(len(X),2));orig=v[idx].copy();wt=strength*(.5+2*sig(m)*(1-sig(m)));wt=np.where(s!=l,wt*.5,wt)
  # Weighted sum of original anchor and repaired target at same position, mathematically equivalent to two losses with only one feature row.
  v[idx,0]=(orig[:,0]*orig[:,1]+(a+step/scale)*wt)/(orig[:,1]+wt);v[idx,1]=orig[:,1]+wt;v.flush();del v
  meta['variants'].append({'id':name+'-'+str(int(strength)),'positions':len(z),'modelWrong':int(wrong.sum()),'oldLabelWrong':int((z[:,4]!=s).sum()),'weightMass':float(wt.sum())})
(P/'target-aggregate.json').write_text(json.dumps(meta,indent=2)+'\n');print(meta)
