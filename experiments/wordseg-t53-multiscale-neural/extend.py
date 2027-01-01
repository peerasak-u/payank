import os
for name in ['OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS']:os.environ[name]='1'
import torch,numpy as np,pathlib,json,time,random,hashlib,sys
from torch import nn
import torch.nn.functional as F
P=pathlib.Path(__file__).resolve().parent;torch.set_num_threads(4);torch.set_num_interop_threads(1)
S=5301;C=24;B=384;scale=json.load(open(P/'target-aggregate.json'))['teacherScale']
class Net(nn.Module):
 def __init__(self):
  super().__init__()
  self.char=nn.Embedding(129,12,padding_idx=0);self.syl=nn.Embedding(4097,8,padding_idx=0);self.shape=nn.Embedding(257,4,padding_idx=0);self.pos=nn.Embedding(13,3,padding_idx=0);self.length=nn.Embedding(13,3,padding_idx=0);self.stem=nn.Linear(30,C)
  self.dw=nn.ModuleList([nn.Conv1d(C,C,3,padding=d,dilation=d,groups=C)for d in (1,2,4)])
  self.pw=nn.ModuleList([nn.Linear(C,C)for _ in self.dw]);self.head=nn.Linear(C,3)
 def forward(self,x):
  mask=(x[...,0:1]!=0);z=torch.cat([self.char(x[...,0]),self.syl(x[...,1]),self.shape(x[...,2]),self.pos(x[...,3]),self.length(x[...,4])],-1)
  h=F.relu(self.stem(z))*mask
  for dw,pw in zip(self.dw,self.pw):
   h=(h+.5*F.relu(pw(F.relu(dw(h.transpose(1,2).contiguous()).transpose(1,2)) )))*mask
  return self.head(h)
data={}
for p,n in json.load(open(P/'data-aggregate.json'))['groups'].items():
 w=int(p);X=np.fromfile(P/f'train-{p}-x.u16',dtype='<u2').reshape(n,w,5).astype(np.int32);Y=np.fromfile(P/f'train-{p}-y.f32',dtype='<f4').reshape(n,w,6);R=np.fromfile(P/f'train-{p}-w.f32',dtype='<f4').reshape(n,3);data[w]=tuple(torch.from_numpy(z)for z in (X,Y,R))
def export(m,name,ep):
 blob=bytearray();meta={}
 for k,t in m.state_dict().items():
  a=t.detach().numpy().astype(np.float32)
  if k.startswith('head.'):a=a[1:2].copy() # only short output at inference
  if 'bias' in k:raw=a.astype('<f4').tobytes();typ='f32';s=1.
  else:s=float(abs(a).max())/127 or 1.;raw=np.clip(np.rint(a/s),-127,127).astype(np.int8).tobytes();typ='i8'
  meta[k]={'offset':len(blob),'n':a.size,'shape':list(a.shape),'type':typ,'scale':s};blob+=raw
 tag=f'{name}-ep{ep}';(P/(tag+'.bin')).write_bytes(blob);(P/(tag+'.json')).write_text(json.dumps({'id':tag,'bytes':len(blob),'channels':C,'dilations':[1,2,4],'tensors':meta,'epoch':ep,'mode':name,'sha256':hashlib.sha256(blob).hexdigest()},separators=(',',':')))
for name in ['own','external']:
 torch.manual_seed(S);rng=np.random.default_rng(S);model=Net()
 # Resume from the frozen sixth-epoch quantized runtime weights (auxiliary output heads reinitialized).
 meta=json.load(open(P/(name+'-ep6.json')));blob=(P/(name+'-ep6.bin')).read_bytes();state=model.state_dict()
 for k,t in meta['tensors'].items():
  dt='<f4' if t['type']=='f32' else 'i1';a=np.frombuffer(blob,dtype=dt,count=t['n'],offset=t['offset']).reshape(t['shape']).astype(np.float32)*t['scale'];v=torch.from_numpy(a)
  if k.startswith('head.'):state[k][1:2].copy_(v)
  else:state[k].copy_(v)
 model.load_state_dict(state);opt=torch.optim.AdamW(model.parameters(),lr=.0015,weight_decay=.01)
 print(name,'parameters',sum(x.numel()for x in model.parameters()),flush=True)
 for ep in range(7,19):
  start=time.time();model.train();batches=[]
  for w,(X,Y,R) in data.items():
   perm=rng.permutation(len(X));batches.extend((w,perm[i:i+B])for i in range(0,len(perm),B))
  rng.shuffle(batches);lossSum=mass=0
  for w,ids in batches:
   X,Y,R=data[w];ids=torch.from_numpy(ids.astype(np.int64));x=X[ids];y=Y[ids];r=R[ids];valid=y[...,0];gold=y[...,1].clamp(0,1);pseudo=(y[...,1]<0);pown=torch.sigmoid(y[...,2]);lat=torch.sigmoid((y[...,3:6]*scale).clamp(-10,10));review=r[:,1,None]>0;weight=valid*r[:,0,None]
   if name=='own':target=torch.where(pseudo,pown,torch.where(review,.65*gold+.35*pown,.25*gold+.75*pown))
   else:target=torch.where(pseudo,.5*pown+.5*lat[...,1],torch.where(review,.65*gold+.15*pown+.2*lat[...,1],.15*gold+.25*pown+.6*lat[...,1]))
   logits=model(x);loss=F.binary_cross_entropy_with_logits(logits[...,1],target,reduction='none')
   if name=='external':
    loss=loss+.15*F.binary_cross_entropy_with_logits(logits[...,0],lat[...,0],reduction='none')+.15*F.binary_cross_entropy_with_logits(logits[...,2],lat[...,2],reduction='none')
   den=weight.sum();q=(loss*weight).sum()/den.clamp(min=1);opt.zero_grad();q.backward();nn.utils.clip_grad_norm_(model.parameters(),1.5);opt.step();lossSum+=q.item()*den.item();mass+=den.item()
  for g in opt.param_groups:g['lr']=.0015*(.93**(ep-6))
  print(name,ep,'loss',lossSum/mass,'sec',round(time.time()-start,1),flush=True)
  if ep in [10,14,18]:export(model,name,ep)
  if ep==18:torch.save(model.state_dict(),P/(name+'-private-ep18.pt'))
