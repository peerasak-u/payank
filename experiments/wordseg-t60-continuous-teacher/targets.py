"""Corrected existing train positions + fresh consensus examples. Training-only float teacher, packed student distillation."""
import pathlib,json,os,numpy as np,shutil
P=pathlib.Path(__file__).resolve().parent;W=P.parent;T=W/'payank-t57-numeric-structure/packages/file-combo';C=W/'payank-t26-cache';F=W/'payank-t56-real-teacher/combined'
X=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);Z=np.memmap(F/'own-features-private.u32',dtype='<u4',mode='r').reshape(-1,84);Y=np.memmap(F/'own-targets-private.f32',dtype='<f4',mode='r').reshape(-1,3);assert len(Z)==len(Y)
A=np.concatenate([np.memmap(W/d/'repair-positions-private.u32',dtype='<u4',mode='r').reshape(-1,6) for d in ['payank-t58-label-repair','payank-t59-scaled-repair']]);assert len(set(map(int,A[:,0])))==len(A)
raw=(T/'weights.bin').read_bytes();levels=np.frombuffer(raw,dtype='i1',count=4).astype(np.float32);pack=np.frombuffer(raw,dtype='u1',offset=4);ix=np.arange(1<<20,dtype=np.uint32);w=levels[(pack[ix>>2]>>((ix&3)*2))&3];cfg=json.loads((T/'result.json').read_text());scale=cfg['scale'];bias=cfg['bias']-cfg['threshold'];sig=lambda x:1/(1+np.exp(-np.clip(x,-20,20)));sums=lambda z:w[z[:,3:44]].sum(1,dtype=np.float32)
# Original 1.27M anchors plus own fresh features, no benchmark. Existing repair positions only adjusted in place.
with open(P/'combined-private.u32','wb')as o:
 for p in [C/'train.u32',F/'own-features-private.u32']:
  with p.open('rb')as f:shutil.copyfileobj(f,o,1024*1024)
anchor=P/'anchor-private.f32'
with anchor.open('wb')as o:
 for k in range(0,len(X),32768):
  a=sums(X[k:k+32768]);m=a*scale+bias;p=sig(m);weight=.15+3*p*(1-p);o.write(np.column_stack([a,weight]).astype('<f4').tobytes())
idx=A[:,0];a=sums(X[idx]);m=a*scale+bias;s=A[:,1];l=A[:,2];old=A[:,4];pred=A[:,5];wrong=(m>0)!=s
# Correct wrong signs and give modest positive support to teacher-consensus label repairs already predicted correctly.
sign=2*s.astype(np.float32)-1
goal=sign*1.25
step=np.where(wrong,np.clip(goal-m,-2.5,2.5),np.where((old!=s)&(np.abs(m)<1.25),np.clip(goal-m,-.7,.7),0.))
step=np.where(s!=l,step*.35,step)
z=sums(Z);zm=z*scale+bias;zs=Y[:,0];zl=Y[:,1];zwrong=(zm>0)!=zs;zgoal=(2*zs-1)*1.25;zstep=np.where(zwrong,np.clip(zgoal-zm,-2.5,2.5),0.);zstep=np.where(zs!=zl,zstep*.35,zstep)
meta={'scope':'All own consensus training labels from T54/55/56 fresh + T58/59 repaired old train. Exact T57 packed raw anchors; corrected original positions adjusted in place, no duplicate old features. Continuous float teacher trained only offline then distilled to unchanged 2-bit base. No external teacher.', 'basePositions':len(X),'freshPositions':len(Z),'repairPositions':len(A),'repairModelWrong':int(wrong.sum()),'repairOldLabelWrong':int((old!=s).sum()),'freshModelWrong':int(zwrong.sum()),'variants':[]}
for strength in (3.,10.):
 f=P/f'mix-{int(strength)}-private.f32';shutil.copyfile(anchor,f);v=np.memmap(f,dtype='<f4',mode='r+',shape=(len(X),2));orig=v[idx].copy();wt=strength*(.5+2*sig(m)*(1-sig(m)));wt=np.where(s!=l,wt*.5,wt);v[idx,0]=(orig[:,0]*orig[:,1]+(a+step/scale)*wt)/(orig[:,1]+wt);v[idx,1]=orig[:,1]+wt;v.flush();del v
 zw=strength*(.5+2*sig(zm)*(1-sig(zm)));zw=np.where(zs!=zl,zw*.5,zw)
 with f.open('ab')as o:o.write(np.column_stack([z+zstep/scale,zw]).astype('<f4').tobytes())
 meta['variants'].append({'strength':strength,'repairWeightMass':float(wt.sum()),'freshWeightMass':float(zw.sum())})
(P/'target-aggregate.json').write_text(json.dumps(meta,indent=2)+'\n');print(meta)
