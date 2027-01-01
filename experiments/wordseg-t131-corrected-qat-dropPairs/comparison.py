import json
from pathlib import Path
import numpy as np
P=Path.cwd();a=json.loads((P/'frozen-fit.json').read_text());b=json.loads((P.parent/'payank-t129-corrected-qat/frozen-fit.json').read_text());B={r['id']:r for r in b['arms']}
row=lambda r:dict(id=r['id'],objective=r['objective'],trimmedBytes=r['trimmedBytes'],threshold=r['threshold'],old=r['scores']['old']['objective'],fresh=r['fresh'],cohorts={k:v['objective'] for k,v in r['scores'].items()})
matched=[dict(dropPairs=row(r),all41=row(B[r['id']]),deltaPP=100*(r['objective']-B[r['id']]['objective']),deltaBytes=r['trimmedBytes']-B[r['id']]['trimmedBytes']) for r in a['arms']]
win=next(r for r in a['arms'] if r['id']==a['bestWithin67725Bytes'])
all41best=max((r for r in b['arms'] if r['trimmedBytes']<=67725),key=lambda r:r['objective'])
c=json.loads((P.parent/'payank-t130-qat-dropPairs/frozen-fit.json').read_text());C={r['id']:r for r in c['arms']}
matched130=[dict(corrected=row(r),v11=row(C[r['id']]),deltaPP=100*(r['objective']-C[r['id']]['objective']),deltaBytes=r['trimmedBytes']-C[r['id']]['trimmedBytes']) for r in a['arms']]
prev130=next(r for r in c['arms'] if r['id']==c['bestWithin69034Bytes'])
cap69=max((r for r in a['arms'] if r['trimmedBytes']<=69034),key=lambda r:r['objective'])
x=np.memmap(P.parent/'payank-t122-active-distill/trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
parity={}
for r in a['arms']:
 d=P/'final'/r['id'];cfg=json.loads((d/'result.json').read_text());w=(d/'weights.bin').read_bytes();levels=np.frombuffer(w[:4],dtype='i1');packed=np.frombuffer(w[4:-1],dtype='u1')
 k=x[:,2:33]&((1<<18)-1)
 s=levels[(packed[k>>2]>>((k&3)*2))&3].sum(axis=1,dtype='i4')
 c=(s.astype('f4')*np.float32(cfg['scale'])+np.float32(cfg['bias']))
 j=(s.astype('f8')*cfg['scale']+cfg['bias']).astype('f4')
 parity[r['id']]=dict(rows=len(x),float32Exact=int((c==j).sum()),maxAbs=float(np.max(np.abs(c-j))),decisionDiffAtZero=int(((c>0)!=(j>0)).sum()),decisionDiffAtThreshold=int(((c>cfg['threshold'])!=(j>cfg['threshold'])).sum()))
o=dict(scope='Same checkpoint/arm T129 vs T131 + score arithmetic precision audit on training matrix. C++ float multiplication/addition vs JS double multiply/add then f32; exact integer sums same. No held/official.',matched=matched,matched130=matched130,bestCapT130=row(prev130),bestWithin69034Bytes=row(cap69),control=row(a['control']),bestCapAll41=row(all41best),bestCapDropPairs=row(win),integerSumArithmeticParity=parity)
(P/'comparison-aggregate.json').write_text(json.dumps(o,indent=2)+'\n')
for r in matched:print(r['dropPairs']['id'],r['deltaPP'],r['deltaBytes'])
print('winner',o['bestCapDropPairs']);print('parity',parity)
