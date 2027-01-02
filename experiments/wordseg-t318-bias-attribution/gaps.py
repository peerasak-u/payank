import numpy as np,json
P='../rebuild/'
M=np.memmap(P+'trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43);F=np.fromfile(P+'folds-private.u8',dtype=np.uint8)
out=[]
for s in (6101,7103):
 for k in range(3):
  m=M[F==k];y=m[:,0].astype(bool);f=m[:,2:33]&1048575
  def read(a):
   file=f'../T317-continuation-suffix/{a}-f{k}-s{s}-ep{4 if a=="base" else 5}'
   b=np.fromfile(file+'.bin',dtype=np.uint8);w=b[:8].view('i1')[b[8:]];c=json.load(open(file+'.json'));return w,c
  b,r,n=map(read,['base','repeat','new'])
  def pred(w,c):
   z=(w[0][f].sum(1)*c[1]['scale']+c[1]['bias']).astype('f4')
   return z>-.3
  p=pred(b,b)
  for arm,a in [('repeat',r),('new',n)]:
   wa=pred(a,b);ba=pred(b,a);actual=pred(a,a)
   def stats(x):
    return dict(cuts=int(x.sum()),add=int((x&~p).sum()),remove=int((~x&p).sum()),fp=int((x&~y).sum()),fn=int((~x&y).sum()))
   out.append(dict(seed=s,fold=k,arm=arm,biasDelta=a[1]['bias']-b[1]['bias'],baseline=stats(p),actual=stats(actual),weightOnly=stats(wa),biasOnly=stats(ba),interactionOnly=int(((wa==p)&(ba==p)&(actual!=p)).sum())))
open('gap-attribution-aggregate.json','w').write(json.dumps(out,indent=2)+'\n')
print('gap attribution',len(out))
