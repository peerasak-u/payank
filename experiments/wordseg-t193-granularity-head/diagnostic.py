import numpy as np,json,pathlib,hashlib
M=np.memmap('../payank-t170-social-budget/new-private.u32',dtype='<u4',mode='r').reshape(-1,43);m=M[M[:,0]==1];y=m[:,1].astype(bool);out={}
def stat(p,y):
 tp=int((p&y).sum());fp=int((p&~y).sum());fn=int((~p&y).sum());return {'tp':tp,'fp':fp,'fn':fn,'f1':2*tp/max(1,2*tp+fp+fn)}
for H in [4096,8192]:
 cfg=json.load(open(f'head{H}.json'));q=np.fromfile(f'head{H}.bin',dtype=np.int8);a=q[m[:,2:33]&(H-1)].astype(np.int32).sum(axis=1)*cfg['scale']+cfg['bias'];p=a>=0
 out[str(H)]={'positions':len(y),'Lpositive':int(y.sum()),'keepBaseline':stat(np.ones_like(y),y),'keepHead':stat(p,y),'mergeBaseline':stat(np.zeros_like(y),~y),'mergeHead':stat(~p,~y),'accuracy':float((p==y).mean()),'logLoss':float(np.mean(np.maximum(a,0)+np.log1p(np.exp(-np.abs(a)))-y*a)),'tableSHA':hashlib.sha256(q.tobytes()).hexdigest()}
pathlib.Path('train-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
