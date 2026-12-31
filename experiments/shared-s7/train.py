"""S7 fresh character-rate compact student with grammar syllable features and independently generated T1 soft labels. No official benchmark data, labels or benchmark-exposed teacher."""
import os,sys,math,time,json,pathlib,random,hashlib,copy,statistics,collections
from checkpoint import fingerprint,restore,save,done,atom_torch,sha
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F
D=pathlib.Path(__file__).parent/'data';M=pathlib.Path(__file__).parent/'models';M.mkdir(exist_ok=True)
torch.set_num_threads(int(os.environ.get('THREADS','4')));torch.set_num_interop_threads(1);torch.backends.mkldnn.enabled=True
SEED=20270105;BATCH=int(os.environ.get('BATCH','512'));EPOCHS=int(os.environ.get('EPOCHS','6'));C=80;L=25
THRESHOLDS=[-.9,-.6,-.3,0,.3,.6,.9]
class Segmenter(nn.Module):
 def __init__(self):
  super().__init__()
  self.char=nn.Embedding(130,24,padding_idx=0);self.ngram=nn.Embedding(32769,16,padding_idx=0);self.syllable=nn.Embedding(32769,16,padding_idx=0);self.pos=nn.Embedding(10,4,padding_idx=0)
  self.stem=nn.Linear(80,C)
  self.dw=nn.ModuleList([nn.Conv1d(C,C,5,padding=2*d,dilation=d,groups=C) for d in [1,2,4,8,16]])
  self.pw=nn.ModuleList([nn.Linear(C,C) for _ in self.dw])
  self.proj=nn.Linear(C*2,48);self.out=nn.Linear(48,1);self.length=nn.Linear(48,L)
 def forward(self,x,aux=False):
  z=torch.cat((self.char(x[:,:,0]),self.ngram(x[:,:,1]),self.ngram(x[:,:,2]),self.syllable(x[:,:,3]),self.pos(x[:,:,4]),self.pos(x[:,:,5])),-1)
  v=F.relu(self.stem(z));h=v
  for d,p in zip(self.dw,self.pw):
   y=F.relu(d(h.transpose(1,2).contiguous())).transpose(1,2).contiguous();h=h+.5*F.relu(p(y))
  u=F.relu(self.proj(torch.cat((v,h),-1)));w=self.out(u).squeeze(-1)
  return (w,self.length(u)) if aux else w
def records(name,suffix):return [json.loads(l) for l in (D/f'{name}.{suffix}.jsonl').open()]
class Dataset:
 def __init__(self,name,multipliers):
  self.idx=records(name,'index');self.runs=records(name,'runs')
  kd=np.fromfile(M/'teacher-train-logits.f16',dtype='<f2') if name=='train' else None;xx=np.fromfile(D/f'{name}.x.bin',dtype='<u2').reshape(-1,6);yy=np.fromfile(D/f'{name}.y.bin',dtype=np.uint8);mm=np.fromfile(D/f'{name}.mask.bin',dtype=np.uint8)
  self.buckets={};sizes={}
  for i,r in enumerate(self.idx):sizes.setdefault(r['pad'],[]).append(i)
  for size,rs in sizes.items():
   x=np.zeros((len(rs),size,6),np.int64);y=np.zeros((len(rs),size),np.float32);mask=np.zeros_like(y);length=np.full((len(rs),size),-100,np.int64);lw=np.zeros_like(y);soft=np.zeros_like(y)
   for k,i in enumerate(rs):
    r=self.idx[i];a=r['offset'];n=r['length'];x[k,:n]=xx[a:a+n];y[k,:n]=yy[a:a+n];weight=r['weight']*multipliers.get(r['source'],1);mask[k,:n]=mm[a:a+n]*weight;
    if kd is not None:soft[k,:n]=kd[a:a+n]
    g=self.runs[r['runId']]['gold'];start=r['start']
    for u,v in zip(g,g[1:]):
     if u>=r['lo'] and u<r['hi'] and v<=start+n and (u==0 or mask[k,u-start]>0):
      # Only observed gold starts, span length class 0..24 for 1..25+ chars.
      length[k,u-start]=min(v-u,25)-1;lw[k,u-start]=weight
   self.buckets[size]=(torch.from_numpy(x),torch.from_numpy(y),torch.from_numpy(mask),torch.from_numpy(length),torch.from_numpy(lw),torch.from_numpy(soft),np.array(rs))
  print(name,len(self.idx),'windows',len(self.runs),'runs',flush=True)
 def batches(self,seed,shuffle=True):
  rng=np.random.default_rng(seed);b=[]
  for size,(x,y,m,l,w,soft,ii) in self.buckets.items():
   o=rng.permutation(len(ii)) if shuffle else np.arange(len(ii))
   for j in range(0,len(ii),BATCH):b.append((size,o[j:j+BATCH]))
  if shuffle:rng.shuffle(b)
  for size,idx in b:
   x,y,m,l,w,soft,ii=self.buckets[size];s=torch.from_numpy(idx.astype(np.int64));yield x.index_select(0,s),y.index_select(0,s),m.index_select(0,s),l.index_select(0,s),w.index_select(0,s),soft.index_select(0,s),ii[idx]
def export(model,epoch,dev):
 data=bytearray();meta={}
 for k,x in model.state_dict().items():
  a=x.detach().numpy().astype(np.float32);n=a.size
  if 'bias' in k:raw=a.astype('<f4').tobytes();typ='f32';scale=1
  else:scale=float(np.max(np.abs(a)))/127 or 1.;raw=np.clip(np.rint(a/scale),-127,127).astype(np.int8).tobytes();typ='i8'
  meta[k]={'offset':len(data),'n':int(n),'shape':list(a.shape),'type':typ,'scale':scale};data+=raw
 cfg={'id':'s7','epoch':epoch,'dim':C,'lengthClasses':L,'dilations':[1,2,4,8,16],'kernel':5,'tensors':meta,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'dev':dev}
 (M/'s3.bin').write_bytes(data);(M/'s3.json').write_text(json.dumps(cfg,indent=2))
def quantize(model):
 q=copy.deepcopy(model).eval()
 with torch.no_grad():
  for k,x in q.named_parameters():
   if 'bias' not in k:
    scale=x.abs().max().item()/127 or 1.;x.copy_(torch.clamp(torch.round(x/scale),-127,127)*scale)
 return q
def eval_boundary(data,model):
 scores=[np.full(r['n'],-1e9,np.float32) for r in data.runs]
 lens=[np.zeros((r['n'],L),np.float32) for r in data.runs]
 with torch.inference_mode():
  for x,y,mask,l,w,soft,idx in data.batches(SEED,False):
   o,s=model(x,True);o=o.numpy();s=F.log_softmax(s,dim=-1).numpy()
   for j,i in enumerate(idx):
    r=data.idx[i];a=r['start'];lo=r['lo'];hi=r['hi'];v=o[j,lo-a:hi-a].copy();active=mask[j,lo-a:hi-a].numpy()>0;v[~active]=-1e9;scores[r['runId']][lo:hi]=v;lens[r['runId']][lo:hi]=s[j,lo-a:hi-a]
 results=[]
 for th in THRESHOLDS:
  counts={}
  for r,z in zip(data.runs,scores):
   n=r['n'];b=[0]+[int(x) for x in np.flatnonzero(z[1:]>th)+1]+[n];g=r['gold'];a=set(zip(b[:-1],b[1:]));g=set(zip(g[:-1],g[1:]));c=counts.setdefault(r['source'],[0,0,0]);c[0]+=len(a&g);c[1]+=len(a);c[2]+=len(g)
  per={k:2*c[0]/(c[1]+c[2]) for k,c in counts.items()};au=[v for k,v in per.items() if k.startswith(('authored','contrast','dual'))];na=[v for k,v in per.items() if not k.startswith(('authored','contrast','dual'))];results.append({'threshold':th,'f1':.5*sum(au)/len(au)+.5*sum(na)/len(na),'sources':per})
 return max(results,key=lambda r:r['f1']),scores,lens
if __name__=='__main__':
 torch.manual_seed(SEED);np.random.seed(SEED);random.seed(SEED)
 meta=json.load(open(M/'teacher-train-logits.json'));assert meta['studentTrainSha']==sha(D/'train.jsonl') and meta['studentRunsSha']==sha(D/'train.runs.jsonl') and meta['studentIndexSha']==sha(D/'train.index.jsonl') and meta['targetSha']==sha(M/'teacher-train-logits.f16')
 mass=collections.defaultdict(float)
 for l in (D/'train.jsonl').open():
  r=json.loads(l);mass[r['source']]+=len(r['text'])*r['weight']
 med=statistics.median(mass.values());mult={s:max(.6,min(2.,(med/m)**.35)) for s,m in mass.items()};renorm=sum(mass.values())/sum(m*mult[s] for s,m in mass.items());mult={s:m*renorm for s,m in mult.items()}
 print('source multipliers',mult,flush=True)
 train=Dataset('train',mult);dev=Dataset('dev',{});m=Segmenter();opt=torch.optim.AdamW(m.parameters(),lr=.003,weight_decay=.01);best=-1
 fp=fingerprint(D,pathlib.Path(__file__),SEED,BATCH,EPOCHS,{'teacherTargetSha':sha(M/'teacher-train-logits.f16')});start,best,best_state,best_dev,best_ep=restore(M,m,opt,fp)
 if best_state is not None:
  live=copy.deepcopy(m.state_dict());m.load_state_dict(best_state);atom_torch(M/'best.pt',best_state);export(m,best_ep,best_dev);m.load_state_dict(live)
 print('parameters',sum(p.numel() for p in m.parameters()),flush=True)
 for ep in range(start,EPOCHS+1):
  m.train();t=time.perf_counter();tot=0;ct=0
  for g in opt.param_groups:g['lr']=.003*.86**(ep-1)
  for step,(x,y,mask,lt,lw,soft,idx) in enumerate(train.batches(SEED+ep)):
   opt.zero_grad(set_to_none=True);z,s=m(x,True);loss=(F.binary_cross_entropy_with_logits(z,y,reduction='none')*mask).sum()/mask.sum().clamp(min=1)
   dist=(F.binary_cross_entropy_with_logits(z/2.,torch.sigmoid(soft/2.),reduction='none')*mask).sum()/mask.sum().clamp(min=1);loss=.6*loss+.4*4*dist;ce=F.cross_entropy(s.transpose(1,2),lt,ignore_index=-100,reduction='none');loss+=.35*(ce*lw).sum()/lw.sum().clamp(min=1)
   loss.backward();torch.nn.utils.clip_grad_norm_(m.parameters(),1.);opt.step();tot+=loss.item();ct+=1
   if step%100==0:print('epoch',ep,'step',step,'loss',round(loss.item(),5),'seconds',round(time.perf_counter()-t,1),flush=True)
  q=quantize(m);d,_,_=eval_boundary(dev,q);print('DEV',ep,json.dumps(d),'elapsed',round(time.perf_counter()-t,1),flush=True)
  if d['f1']>best:
   best=d['f1'];best_state=copy.deepcopy(m.state_dict());best_dev=d;best_ep=ep;export(m,ep,d);atom_torch(M/'best.pt',best_state)
  save(M,m,opt,fp,ep,best,best_state,best_dev,best_ep)
 done(M,fp,best,best_ep);print('FINISHED',best,flush=True)
