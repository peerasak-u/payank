"""Distill own clean teacher on broad raw nonbenchmark training text, NEVER use old weak label field."""
import pathlib,json,numpy as np,shutil
P=pathlib.Path.cwd();W=P.parent;C=W/'payank-t26-cache';D=W/'payank-t75-clean-broad-growth';S=W/'payank-t76-clean-broad-distill'
X=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);Z=np.memmap(D/'clean-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
excluded=set(json.loads((W/'payank-t61-clean-room/exclude-legacy-ids-private.json').read_text()));excluded.update(r['rowIndex']for r in map(json.loads,(W/'payank-t72-broad-reannotation/quality-train-private.jsonl').read_text().splitlines()))
# Original row ID column only for exclusion, original labels column explicitly ignored.
mask=~np.isin(X[:,0],list(excluded));rawpositions=int(mask.sum())
with open(P/'combined-private.u32','wb')as o:
 for k in range(0,len(X),32768):
  z=X[k:k+32768][mask[k:k+32768]];a=np.empty((len(z),43),dtype='<u4');a[:,:2]=0;a[:,2:]=z[:,3:44];o.write(a.tobytes())
 o.write(Z.tobytes())
fit=json.loads((D/'frozen-fit.json').read_text());sf=json.loads((S/'frozen-fit.json').read_text())
meta={'scope':'Only raw prior train features on non-reannotated IDs, no old labels accessed. Own T75 clean teacher logits on raw text, strong own clean supervised+teacher target on clean features. Compare clean-only T76 frozen control at each size; low raw weights. No benchmark/evaluation labels or external teacher.','excludedReannotatedRows':len(excluded),'rawPositions':rawpositions,'cleanPositions':len(Z),'arms':[]}
for bits in (16,18):
 H=1<<bits;maskBits=H-1;tid=next(i for i in fit['selected']if i.startswith(f'expanded-b{bits}-')and i.endswith('float'));d=D/'final'/tid;tc=json.loads((d/'result.json').read_text());tw=np.frombuffer((d/'weights.bin').read_bytes(),dtype='<f4');tbias=tc['bias']-tc['threshold'];assert len(tw)==H
 sid=max((a for a in sf['arms']if a['id'] in sf['selected']and f'-b{bits}-'in a['id']),key=lambda a:a['objective'])['id'];s=S/'final'/sid;sc=json.loads((s/'result.json').read_text());bias=sc['bias']-sc['threshold'];scale=sc['scale'];packed=(s/'weights.bin').read_bytes();levels=np.frombuffer(packed,dtype='i1',count=4);code=np.frombuffer(packed,dtype='u1',offset=4);idx=np.arange(H,dtype=np.uint32);init=levels[(code[idx>>2]>>((idx&3)*2))&3];(P/f'b{bits}-start.bin').write_bytes(packed);init.tofile(P/f'b{bits}-start-original.bin');(P/f'b{bits}-cfg.json').write_text(json.dumps({'scale':scale,'bias':bias,'threshold':0,'bits':bits}))
 # Read only constructed features in combined file; old labels nowhere.
 A=np.memmap(P/'combined-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 for strength in (.08,.25):
  f=P/f'b{bits}-raw{strength:g}-private.f32'
  with f.open('wb')as o:
   for k in range(0,len(A),32768):
    z=A[k:k+32768];tm=tw[z[:,2:]&maskBits].sum(1)+tbias;p=1/(1+np.exp(-np.clip(tm,-20,20)));w=.25+2*p*(1-p);clean=np.arange(k,k+len(z))>=rawpositions
    y=z[:,0];l=z[:,1];g=np.where(y>0,1.5,-1.5);g=np.where((y>0)&(l==0),.6,g);target=np.where(clean,.8*tm+.2*g,tm);wt=np.where(clean,w,w*strength);o.write(np.column_stack([(target-bias)/scale,wt]).astype('<f4').tobytes())
  meta['arms'].append({'bits':bits,'teacher':tid,'start':sid,'rawWeight':strength,'size':f.stat().st_size})
(P/'target-aggregate.json').write_text(json.dumps(meta,indent=2)+'\n');print(meta)
