"""Train two tiny character-level, bidirectional neural word segmenters.
The only feature ablation is access to Payank syllable embedding and positions.
No external test/diagnostic labels used. Selection on quantized development
Thai-run word F1, equal macro over predeclared data sources.
"""
import os,sys,math,time,json,pathlib,random,hashlib,gzip,copy
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F
D=pathlib.Path(__file__).parent/'data';M=pathlib.Path(__file__).parent/'models';M.mkdir(exist_ok=True)
torch.set_num_threads(int(os.environ.get("THREADS","6")));torch.set_num_interop_threads(1)
torch.backends.mkldnn.enabled=True
SEED=52078;BATCH=int(os.environ.get("BATCH","256"));EPOCHS=int(os.environ.get("EPOCHS","6"))
MODES=['wide','joint','cascade']
THRESHOLDS=[-.9,-.6,-.3,0,.3,.6,.9]
class Segmenter(nn.Module):
 def __init__(self,mode='wide'):
  super().__init__();self.mode=mode;self.use_sy=True
  self.char=nn.Embedding(130,24,padding_idx=0)
  self.ngram=nn.Embedding(8193,16,padding_idx=0)
  self.syllable=nn.Embedding(8193,16,padding_idx=0)
  self.pos=nn.Embedding(10,4,padding_idx=0)
  self.conv3=nn.Conv1d(80,32,3,padding=1)
  self.conv5=nn.Conv1d(80,32,5,padding=2)
  if mode in ('dilated','dilated-joint'):
   self.blocks=nn.ModuleList([nn.Conv1d(64,64,3,padding=d,dilation=d) for d in (1,2,4,8,16)])
   self.proj=nn.Linear(128,48)
  else:
   self.lstm=nn.LSTM(64,48,batch_first=True,bidirectional=True,num_layers=2)
   self.proj=nn.Linear(160,48)
  if mode in ('joint','cascade','dilated-joint'):self.morph=nn.Linear(48,1)
  self.out=nn.Linear(49 if mode=='cascade' else 48,1)
 def forward(self,x,aux=False):
  c=self.char(x[:,:,0]);l=self.ngram(x[:,:,1]);r=self.ngram(x[:,:,2]);sy=self.syllable(x[:,:,3]);a=self.pos(x[:,:,4]);b=self.pos(x[:,:,5])
  z=torch.cat((c,l,r,sy,a,b),-1).transpose(1,2).contiguous()
  v=torch.cat((F.relu(self.conv3(z)),F.relu(self.conv5(z))),1).transpose(1,2).contiguous()
  if self.mode in ('dilated','dilated-joint'):
   h=v.transpose(1,2).contiguous()
   for layer in self.blocks:h=h+F.relu(layer(h))*.5
   h=h.transpose(1,2).contiguous()
  else:h,_=self.lstm(v)
  u=F.relu(self.proj(torch.cat((v,h),-1)))
  m=self.morph(u) if hasattr(self,'morph') else None
  w=self.out(torch.cat((u,torch.sigmoid(m)),-1) if self.mode=='cascade' else u).squeeze(-1)
  return (w,None if m is None else m.squeeze(-1)) if aux else w
def records(name,suffix):return [json.loads(l) for l in (D/f'{name}.{suffix}.jsonl').open()]
class Dataset:
 def __init__(self,name):
  self.idx=records(name,'index');self.runs=records(name,'runs')
  xx=np.fromfile(D/f'{name}.x.bin',dtype='<u2').reshape(-1,6);yy=np.fromfile(D/f'{name}.y.bin',dtype=np.uint8);mm=np.fromfile(D/f'{name}.mask.bin',dtype=np.uint8);am=np.fromfile(D/f'{name}.morph.bin',dtype=np.uint8);ak=np.fromfile(D/f'{name}.morphmask.bin',dtype=np.uint8)
  self.buckets={}
  sizes={}
  for i,r in enumerate(self.idx):sizes.setdefault(r['pad'],[]).append(i)
  for size,rs in sizes.items():
   x=np.zeros((len(rs),size,6),np.int64);y=np.zeros((len(rs),size),np.float32);mask=np.zeros((len(rs),size),np.float32);morph=np.zeros_like(y);morphmask=np.zeros_like(mask)
   for k,i in enumerate(rs):
    r=self.idx[i];a=r['offset'];n=r['length'];x[k,:n]=xx[a:a+n];y[k,:n]=yy[a:a+n];mask[k,:n]=mm[a:a+n]*r['weight'];morph[k,:n]=am[a:a+n];morphmask[k,:n]=ak[a:a+n]*r['morphWeight']
   self.buckets[size]=(torch.from_numpy(x),torch.from_numpy(y),torch.from_numpy(mask),torch.from_numpy(morph),torch.from_numpy(morphmask),np.array(rs))
  print(name,len(self.idx),'windows',len(self.runs),'runs',sum(x[0].numel()*8 for x in self.buckets.values())//1000000,'MB padded features',flush=True)
 def batches(self,seed,shuffle=True):
  rng=np.random.default_rng(seed);b=[]
  for size,(x,y,m,am,ak,ii) in self.buckets.items():
   order=rng.permutation(len(ii)) if shuffle else np.arange(len(ii))
   for j in range(0,len(ii),BATCH):b.append((size,order[j:j+BATCH]))
  if shuffle:rng.shuffle(b)
  for size,idx in b:
   x,y,m,am,ak,ii=self.buckets[size];sel=torch.from_numpy(idx.astype(np.int64));yield x.index_select(0,sel),y.index_select(0,sel),m.index_select(0,sel),am.index_select(0,sel),ak.index_select(0,sel),ii[idx]
def export(model,model_id,threshold,epoch,dev):
 data=bytearray();meta={}
 for k,x in model.state_dict().items():
  if not model.use_sy and k in ('syllable.weight','pos.weight'):continue
  a=x.detach().cpu().numpy().astype(np.float32)
  if 'bias' in k:
   raw=a.astype('<f4').tobytes();typ='f32';scale=1
  else:
   scale=float(np.max(np.abs(a)))/127 or 1.0
   q=np.clip(np.rint(a/scale),-127,127).astype(np.int8);raw=q.tobytes();typ='i8'
  meta[k]={'offset':len(data),'n':int(a.size),'shape':list(a.shape),'type':typ,'scale':scale}
  data+=raw
 cfg={'id':model_id,'mode':model.mode,'useSyllable':model.use_sy,'epoch':epoch,'threshold':threshold,'tensors':meta,'bytes':len(data),'gzipBytes':len(gzip.compress(data)),'sha256':hashlib.sha256(data).hexdigest(),'dev':dev}
 return bytes(data),cfg
def quantize_clone(model):
 # Same tensor scale/rounding as exported JS runtime. Bias remains float32.
 q=copy.deepcopy(model).eval()
 with torch.no_grad():
  for k,x in q.named_parameters():
   if 'bias' in k:continue
   scale=x.abs().max().item()/127 or 1
   x.copy_(torch.clamp(torch.round(x/scale),-127,127)*scale)
 return q
def stats(data,model):
 model.eval();scores=[np.full(r['n'],-1e9,np.float32) for r in data.runs]
 with torch.inference_mode():
  for x,y,mask,am,ak,idx in data.batches(SEED,False):
   o=model(x).cpu().numpy()
   for j,i in enumerate(idx):
    r=data.idx[i];a=r['start'];lo=r['lo'];hi=r['hi'];val=o[j,lo-a:hi-a].copy()
    # mask denotes legal center positions; whitespace/run edges fixed.
    active=mask[j,lo-a:hi-a].numpy()>0
    val[~active]=-1e9
    scores[r['runId']][lo:hi]=val
 results=[]
 for th in THRESHOLDS:
  counts={}
  for r,z in zip(data.runs,scores):
   n=r['n'];b=[0]+[int(x) for x in np.flatnonzero(z[1:]>th)+1]+[n];gold=r['gold']
   a=set(zip(b[:-1],b[1:]));g=set(zip(gold[:-1],gold[1:]));c=counts.setdefault(r['source'],[0,0,0,0,0])
   c[0]+=len(a&g);c[1]+=len(a);c[2]+=len(g);c[3]+=a==g;c[4]+=1
  per={k:{'f1':2*c[0]/(c[1]+c[2]),'runs':c[4],'exact':c[3]/c[4]} for k,c in counts.items()}
  # Equal importance to authored vs real-world weak/supplied dev families, not their row counts.
  authored=[v['f1'] for k,v in per.items() if k.startswith(('authored','contrast','dual'))];natural=[v['f1'] for k,v in per.items() if not k.startswith(('authored','contrast','dual'))]
  results.append({'threshold':th,'f1':.5*sum(authored)/len(authored)+.5*sum(natural)/len(natural),'sources':per})
 return max(results,key=lambda r:r['f1'])
def fit(mode,train,dev):
 torch.manual_seed(SEED);np.random.seed(SEED);random.seed(SEED)
 model=Segmenter(mode);opt=torch.optim.AdamW(model.parameters(),lr=.003,weight_decay=.01)
 historical=[];best=None;start=time.perf_counter();first_epoch=1;next_step=0;resume_tot=0;resume_count=0;resume_elapsed=0
 data_sha=hashlib.sha256((D/'lineage.json').read_bytes()).hexdigest()
 checkpoint=M/f'{mode}.pt'
 if checkpoint.exists():
  state=torch.load(checkpoint,map_location='cpu',weights_only=False)
  assert state['mode']==mode and state['batch']==BATCH and state['epochs']==EPOCHS
  model.load_state_dict(state['model']);opt.load_state_dict(state['optimizer'])
  assert state.get('data_sha',data_sha)==data_sha,'checkpoint dataset differs'
  historical=state['historical'];best=state['best'];next_step=state.get('next_step',0);first_epoch=state['epoch']+(0 if next_step else 1)
  resume_tot=state.get('running_tot',0);resume_count=state.get('running_count',0);resume_elapsed=state.get('running_elapsed',0)
  print('RESUME',mode,'epoch',first_epoch,'step',next_step,flush=True)
  if first_epoch>EPOCHS:
   print('FINISHED',mode,'checkpoint',best['f1'],flush=True);return
 def save_checkpoint(epoch,next_step=0,tot=0,count=0,elapsed=0):
  tmp=checkpoint.with_suffix('.pt.tmp');torch.save({'mode':mode,'batch':BATCH,'epochs':EPOCHS,'epoch':epoch,'next_step':next_step,'running_tot':tot,'running_count':count,'running_elapsed':elapsed,'data_sha':data_sha,'model':model.state_dict(),'optimizer':opt.state_dict(),'historical':historical,'best':best},tmp);tmp.replace(checkpoint)
 print('START',mode,'parameters',sum(x.numel() for x in model.parameters()),flush=True)
 for epoch in range(first_epoch,EPOCHS+1):
  model.train();tot=resume_tot if epoch==first_epoch else 0;count=resume_count if epoch==first_epoch else 0;t=time.perf_counter()-(resume_elapsed if epoch==first_epoch else 0)
  for group in opt.param_groups:group['lr']=.003*(.85**(epoch-1))
  for i,(x,y,mask,am,ak,idx) in enumerate(train.batches(SEED+epoch)):
   if epoch==first_epoch and i<next_step:continue
   opt.zero_grad(set_to_none=True);logits,morph=model(x,aux=True)
   loss=(F.binary_cross_entropy_with_logits(logits,y,reduction='none')*mask).sum()/mask.sum().clamp(min=1)
   if morph is not None and ak.sum()>0:
    loss=loss+.18*(F.binary_cross_entropy_with_logits(morph,am,reduction='none')*ak).sum()/ak.sum()
   loss.backward();torch.nn.utils.clip_grad_norm_(model.parameters(),1.0);opt.step();tot+=loss.item();count+=1
   if i%100==0:print(mode,'epoch',epoch,'step',i,'loss',round(loss.item(),4),'seconds',round(time.perf_counter()-t,1),flush=True)
   if (i+1)%100==0:save_checkpoint(epoch,i+1,tot,count,time.perf_counter()-t)
  q=quantize_clone(model);d=stats(dev,q);r={'epoch':epoch,'loss':tot/count,'elapsed':round(time.perf_counter()-t,2),**d};historical.append(r)
  print('DEV',mode,json.dumps(r),flush=True)
  if best is None or d['f1']>best['f1']:
   best=d;data,cfg=export(model,mode,d['threshold'],epoch,d)
   (M/f'{mode}.bin').write_bytes(data);(M/f'{mode}.json').write_text(json.dumps(cfg,indent=2))
   # Python quantized-model sample outputs for JS numerical equivalence check.
   samples=[]
   with torch.inference_mode():
    for x,y,mask,am,ak,idx in dev.batches(SEED,False):
     for j in range(min(3,len(idx))):
      a=x[j:j+1];z=q(a)[0].tolist();samples.append({'features':a[0].tolist(),'logits':z})
     if len(samples)>=12:break
   (M/f'{mode}-parity.json').write_text(json.dumps(samples,separators=(',',':')))
  (M/f'{mode}-training.json').write_text(json.dumps(historical,indent=2))
  save_checkpoint(epoch)
 print('FINISHED',mode,round(time.perf_counter()-start,1),best['f1'],flush=True)
if __name__=='__main__':
 train=Dataset('train');dev=Dataset('dev')
 for mode in (sys.argv[1:] or MODES):fit(mode,train,dev)
