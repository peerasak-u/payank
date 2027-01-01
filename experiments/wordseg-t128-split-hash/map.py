import json,numpy as np,pathlib,hashlib
P=pathlib.Path.cwd();f=P.parent/'payank-t114-granularity-ablation/trusted-features-private.u32'
X=np.memmap(f,dtype='<u4',mode='r').reshape(-1,43);assert len(X)==291820
cfg=json.load(open('feature-config.json'))['arms'];summary={'scope':'Train-only trusted matrix, first 41 hashed columns map by namespace. Verify labels unchanged, mapping bounds and isolated ranges; corpus parity separately.','positions':len(X),'sourceSha256':hashlib.sha256(f.read_bytes()).hexdigest(),'arms':{}}
for a,c in cfg.items():
 Y=np.memmap(P/f'{a}-features-private.u32',dtype='<u4',mode='w+',shape=X.shape)
 Y[:,:2]=X[:,:2];Y[:,2:23]=X[:,2:23]&((1<<c['structural'])-1)
 Y[:,23:]=(X[:,23:]&((1<<c['literal'])-1))+c['offset'];Y.flush()
 assert np.array_equal(Y[:,:2],X[:,:2]);assert Y[:,2:].max()<c['H']
 if c['offset']:assert Y[:,2:23].max()<c['offset']<=Y[:,23:].min()
 groups=[np.unique(Y[:,2:23]),np.unique(Y[:,23:])]
 occ=np.bincount(Y[:,2:].ravel(),minlength=c['H']);summary['arms'][a]={'coefficients':c['H'],'observed':int((occ>0).sum()),'structuralUnique':len(groups[0]),'literalUnique':len(groups[1]),'sharedBuckets':len(np.intersect1d(*groups)),'matrixSha256':hashlib.sha256((P/f'{a}-features-private.u32').read_bytes()).hexdigest()}
 del Y
(P/'mapping-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n')
print(summary)
