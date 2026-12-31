"""S8 fresh S6 architecture and seed with confidence-aware weak-label hard-loss masking. Original Payank syllable offset and independent T1 teacher confidence jointly support disagreement. No official benchmark data or teacher exposure. Reviewed independent diagnostic not used in training."""
import os,sys,math,time,json,pathlib,random,hashlib,copy,statistics,collections
from checkpoint import fingerprint,restore,save,done,atom_torch,sha
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F
D=pathlib.Path(__file__).parent/'data';M=D.parent/'models';M.mkdir(exist_ok=True)
torch.set_num_threads(int(os.environ.get('THREADS','3')));torch.set_num_interop_threads(1)
S=20270105;BATCH=int(os.environ.get('BATCH','512'));EPOCHS=int(os.environ.get('EPOCHS','6'));C=64;O=12;L=25
class Net(nn.Module):
 def __init__(self):
  super().__init__();self.emb=nn.Embedding(32769,24,padding_idx=0);self.local=nn.Embedding(8193,8,padding_idx=0);self.localBias=nn.Embedding(8193,1,padding_idx=0);nn.init.zeros_(self.localBias.weight);self.charLocal=nn.Embedding(16385,8,padding_idx=0);self.charBias=nn.Embedding(16385,1,padding_idx=0);nn.init.zeros_(self.charBias.weight)
  self.stem=nn.Linear(144,C);self.dw=nn.ModuleList([nn.Conv1d(C,C,5,padding=2*d,dilation=d,groups=C) for d in [1,2,4,8,16]])
  self.pw=nn.ModuleList([nn.Linear(C,C) for _ in self.dw]);self.proj=nn.Linear(C*2,48);self.out=nn.Linear(48,O);self.length=nn.Linear(48,L);self.localProj=nn.Linear(48,8);self.charProj=nn.Linear(48,8)
 def forward(self,x,lc,aux=False):
  z=self.emb(x).flatten(2);v=F.relu(self.stem(z));h=v
  for d,p in zip(self.dw,self.pw):h=h+.5*F.relu(p(F.relu(d(h.transpose(1,2).contiguous())).transpose(1,2).contiguous()))
  u=F.relu(self.proj(torch.cat((v,h),-1)));l1=lc[...,0];l2=lc[...,1];z=self.out(u)+self.localBias(l1).squeeze(-1)+(self.local(l1)*self.localProj(u).unsqueeze(2)).sum(-1)*.3535533905932738+self.charBias(l2).squeeze(-1)+(self.charLocal(l2)*self.charProj(u).unsqueeze(2)).sum(-1)*.3535533905932738
  return (z,self.length(u)) if aux else z
def read(n,s):return [json.loads(l) for l in (D/f'{n}.{s}.jsonl').open()]
class DS:
 def __init__(self,name,mult):
  self.idx=read(name,'index');self.runs=read(name,'runs');kd=np.fromfile(M/'teacher-train-logits.f16',dtype='<f2').reshape(-1,O) if name=='train' else None;xx=np.fromfile(D/f'{name}.x.bin',dtype='<u2').reshape(-1,6);ll=np.fromfile(D/f'{name}.local.bin',dtype='<u2').reshape(-1,O,2);yy=np.fromfile(D/f'{name}.y.bin',dtype=np.uint8).reshape(-1,O);mm=np.fromfile(D/f'{name}.mask.bin',dtype=np.uint8).reshape(-1,O);lt=np.fromfile(D/f'{name}.length.bin',dtype=np.uint8)
  self.b={};sizes={}
  for i,r in enumerate(self.idx):sizes.setdefault(r['pad'],[]).append(i)
  for size,rs in sizes.items():
   x=np.zeros((len(rs),size,6),np.int64);lc=np.zeros((len(rs),size,O,2),np.int64);y=np.zeros((len(rs),size,O),np.float32);mask=np.zeros_like(y);l=np.full((len(rs),size),-100,np.int64);lw=np.zeros((len(rs),size),np.float32);soft=np.zeros_like(y)
   for k,i in enumerate(rs):
    r=self.idx[i];a=r['offset'];n=r['length'];wt=r['weight']*mult.get(r['source'],1);x[k,:n]=xx[a:a+n];lc[k,:n]=ll[a:a+n];y[k,:n]=yy[a:a+n];mask[k,:n]=mm[a:a+n]*wt;t=lt[a:a+n].astype(np.int64);valid=t!=255;t[~valid]=-100;l[k,:n]=t;lw[k,:n]=valid*wt;
    if kd is not None:soft[k,:n]=kd[a:a+n]
   self.b[size]=tuple(map(torch.from_numpy,(x,lc,y,mask,l,lw,soft)))+(np.array(rs),)
  print(name,len(self.idx),len(self.runs),flush=True)
 def batches(self,seed,shuffle=True):
  rng=np.random.default_rng(seed);b=[]
  for size,(*ts,ii) in self.b.items():
   order=rng.permutation(len(ii)) if shuffle else np.arange(len(ii))
   for k in range(0,len(ii),BATCH):b.append((size,order[k:k+BATCH]))
  if shuffle:rng.shuffle(b)
  for size,idx in b:
   *ts,ii=self.b[size];sel=torch.from_numpy(idx.astype(np.int64));yield (*[t.index_select(0,sel) for t in ts],ii[idx])
def quant(m):
 q=copy.deepcopy(m).eval()
 with torch.no_grad():
  for k,x in q.named_parameters():
   if 'bias' not in k:
    scale=x.abs().max().item()/127 or 1.;x.copy_(torch.clamp(torch.round(x/scale),-127,127)*scale)
 return q
def evaluate(dev,m):
 scores=[np.full(r['n'],-1e9,np.float32) for r in dev.runs]
 with torch.inference_mode():
  for x,lc,y,mask,l,lw,soft,idx in dev.batches(S,False):
   z=m(x,lc).numpy();mk=mask.numpy()
   for k,i in enumerate(idx):
    r=dev.idx[i];run=dev.runs[r['runId']]
    for j in range(r['lo']-r['start'],r['hi']-r['start']):
     a,b=run['sy'][j+r['start']];v=z[k,j,:b-a].copy();v[mk[k,j,:b-a]<=0]=-1e9;scores[r['runId']][a:b]=v
 best=None
 for th in [-.9,-.6,-.3,0,.3,.6,.9]:
  counts={}
  for r,z in zip(dev.runs,scores):
   b=[0]+[int(x) for x in np.flatnonzero(z[1:]>th)+1]+[r['n']];p=set(zip(b[:-1],b[1:]));g=set(zip(r['gold'][:-1],r['gold'][1:]));c=counts.setdefault(r['source'],[0,0,0]);c[0]+=len(p&g);c[1]+=len(p);c[2]+=len(g)
  per={k:2*v[0]/(v[1]+v[2]) for k,v in counts.items()};a=[v for k,v in per.items() if k.startswith(('authored','contrast','dual'))];b=[v for k,v in per.items() if not k.startswith(('authored','contrast','dual'))];d={'f1':.5*sum(a)/len(a)+.5*sum(b)/len(b),'threshold':th,'sources':per}
  if best is None or d['f1']>best['f1']:best=d
 return best
def export(m,ep,d):
 data=bytearray();ts={}
 for k,x in m.state_dict().items():
  a=x.detach().numpy().astype(np.float32)
  if 'bias' in k:raw=a.astype('<f4').tobytes();typ='f32';scale=1.
  else:scale=float(np.max(np.abs(a)))/127 or 1.;raw=np.clip(np.rint(a/scale),-127,127).astype(np.int8).tobytes();typ='i8'
  ts[k]={'offset':len(data),'n':a.size,'shape':list(a.shape),'type':typ,'scale':scale};data+=raw
 (M/'s3.bin').write_bytes(data);(M/'s3.json').write_text(json.dumps({'id':'s3','dim':C,'offsets':O,'lengthClasses':L,'dilations':[1,2,4,8,16],'kernel':5,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'tensors':ts,'epoch':ep,'dev':d},indent=2))
if __name__=='__main__':
 torch.manual_seed(S);np.random.seed(S);random.seed(S);mass=collections.defaultdict(float)
 meta=json.load(open(M/'teacher-train-logits.json'));assert meta['studentTrainSha']==sha(D/'train.jsonl') and meta['studentRunsSha']==sha(D/'train.runs.jsonl') and meta['targetSha']==sha(M/'teacher-train-logits.f16');assert meta['teacherTrainSha']==meta['studentTrainSha']
 for l in (D/'train.jsonl').open():
  r=json.loads(l);mass[r['source']]+=len(r['text'])*r['weight']
 med=statistics.median(mass.values());mult={s:max(.6,min(2.,(med/m)**.35)) for s,m in mass.items()};rn=sum(mass.values())/sum(m*mult[s] for s,m in mass.items());mult={s:m*rn for s,m in mult.items()}
 tr=DS('train',mult);dev=DS('dev',{});m=Net();opt=torch.optim.AdamW(m.parameters(),lr=.003,weight_decay=.01);best=-1
 fp=fingerprint(D,pathlib.Path(__file__),S,BATCH,EPOCHS,{'teacherTargetSha':hashlib.sha256((M/'teacher-train-logits.f16').read_bytes()).hexdigest()});start,best,best_state,best_dev,best_ep=restore(M,m,opt,fp)
 if best_state is not None:
  live=copy.deepcopy(m.state_dict());m.load_state_dict(best_state);atom_torch(M/'best.pt',best_state)
  export(m,best_ep,best_dev)
  m.load_state_dict(live)
 print('parameters',sum(p.numel() for p in m.parameters()),flush=True)
 for ep in range(start,EPOCHS+1):
  m.train();t=time.perf_counter()
  for g in opt.param_groups:g['lr']=.003*.86**(ep-1)
  for step,(x,lc,y,mask,l,lw,soft,idx) in enumerate(tr.batches(S+ep)):
   opt.zero_grad(set_to_none=True);z,s=m(x,lc,True)
   weak=torch.tensor([tr.idx[int(i)]['source'] in {'wiki','tatoeba','talpco-weakword','syntheticNER'} for i in idx],dtype=torch.bool).view(-1,1,1)
   start=torch.arange(O).view(1,1,O)==0
   conflict=weak & (((soft>2.4)&(y<.5)&start)|((soft< -2.4)&(y>.5)&~start))
   hardmask=mask*torch.where(conflict,.2,1.)
   loss=(F.binary_cross_entropy_with_logits(z,y,reduction='none')*hardmask).sum()/mask.sum().clamp(min=1)
   dist=(F.binary_cross_entropy_with_logits(z/2.,torch.sigmoid(soft/2.),reduction='none')*mask).sum()/mask.sum().clamp(min=1);loss=.6*loss+.4*4*dist;ce=F.cross_entropy(s.transpose(1,2),l,ignore_index=-100,reduction='none');loss+=.35*(ce*lw).sum()/lw.sum().clamp(min=1);loss.backward();torch.nn.utils.clip_grad_norm_(m.parameters(),1.);opt.step()
   if step%100==0:print('epoch',ep,'step',step,'loss',round(loss.item(),5),'seconds',round(time.perf_counter()-t,1),flush=True)
  d=evaluate(dev,quant(m));print('DEV',ep,json.dumps(d),'elapsed',round(time.perf_counter()-t,1),flush=True)
  if d['f1']>best:best=d['f1'];best_state=copy.deepcopy(m.state_dict());best_dev=d;best_ep=ep;export(m,ep,d);atom_torch(M/'best.pt',best_state)
  save(M,m,opt,fp,ep,best,best_state,best_dev,best_ep)
 done(M,fp,best,best_ep);print('FINISHED',best,flush=True)
