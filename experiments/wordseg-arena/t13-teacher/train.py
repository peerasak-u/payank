"""T13 offline only. Never access official corpus or scores. Fresh seed, T12 hard labels."""
import os,sys,time,random,math,json,copy,pathlib,hashlib,collections
import numpy as np,torch
from torch import nn
import torch.nn.functional as F
H=pathlib.Path(__file__).resolve().parent; B=H.parent.parent; D=H/'data'; M=H/'models'
sys.path.insert(0,str(B))
from checkpoint import sha,fingerprint,restore,save,atom_torch,atom_json,done
THREADS=int(os.getenv('THREADS','5'));torch.set_num_threads(THREADS);torch.set_num_interop_threads(1)
SEED=20261231; BATCH=512; EPOCHS=6; C=128; L=25; LIMIT=35*60
class Block(nn.Module):
 def __init__(self,d):
  super().__init__();self.dw=nn.Conv1d(C,C,5,padding=2*d,dilation=d,groups=C);self.pw=nn.Conv1d(C,C,1);self.norm=nn.LayerNorm(C)
 def forward(self,h):
  v=self.pw(F.gelu(self.dw(h))).transpose(1,2)
  return h+.5*F.gelu(self.norm(v)).transpose(1,2)
class Net(nn.Module):
 def __init__(self):
  super().__init__();self.char=nn.Embedding(130,48,padding_idx=0);self.ngram=nn.Embedding(16385,64,padding_idx=0);self.sy=nn.Embedding(16385,64,padding_idx=0);self.pos=nn.Embedding(10,8,padding_idx=0)
  self.stem=nn.Linear(256,C);self.blocks=nn.ModuleList(Block(d) for d in (1,2,4,8,16));self.proj=nn.Linear(2*C,C);self.out=nn.Linear(C,1);self.length=nn.Linear(C,L);self.drop=nn.Dropout(.1)
 def forward(self,x,aux=False):
  z=torch.cat((self.char(x[:,:,0]),self.ngram(x[:,:,1]),self.ngram(x[:,:,2]),self.sy(x[:,:,3]),self.pos(x[:,:,4]),self.pos(x[:,:,5])),-1)
  v=F.gelu(self.stem(z));h=v.transpose(1,2).contiguous()
  for blk in self.blocks:h=blk(h)
  u=self.drop(F.gelu(self.proj(torch.cat((v,h.transpose(1,2)),-1))));o=self.out(u).squeeze(-1)
  return (o,self.length(u)) if aux else o
def read(p):return [json.loads(x) for x in p.open()]
class Data:
 def __init__(self):
  self.ix=read(D/'train.index.jsonl');self.x=np.memmap(D/'train.x.bin',mode='r',dtype='<u2').reshape(-1,6);self.y=np.memmap(D/'train.y.bin',mode='r',dtype='uint8');self.m=np.memmap(D/'train.mask.bin',mode='r',dtype='uint8');self.lt=np.memmap(D/'train.length.bin',mode='r',dtype='uint8');self.hard=np.memmap(D/'train.hard.bin',mode='r',dtype='uint8');self.mu=json.load(open(H/'prepared.json'))['multipliers'];self.buckets=collections.defaultdict(list)
  for i,w in enumerate(self.ix):self.buckets[w['pad']].append(i)
 def batches(self,seed,shuffle=True):
  rng=np.random.default_rng(seed);bs=[]
  for p,ids in self.buckets.items():
   o=rng.permutation(ids) if shuffle else np.array(ids)
   # bounded dense tensors: at most 8192 char slots per batch, min 64 windows.
   size=min(BATCH,max(64,8192//p))
   bs.extend((p,o[j:j+size]) for j in range(0,len(o),size))
  if shuffle:rng.shuffle(bs)
  for p,ids in bs:
   n=len(ids);x=np.zeros((n,p,6),np.int64);y=np.zeros((n,p),np.float32);m=np.zeros_like(y);l=np.full((n,p),-100,np.int64);lw=np.zeros_like(y)
   for k,i in enumerate(ids):
    w=self.ix[i];a=w['offset'];b=a+w['length'];q=b-a;weight=w['weight']*self.mu[w['source']];x[k,:q]=self.x[a:b];y[k,:q]=self.y[a:b];m[k,:q]=self.m[a:b]*weight*(1+.5*self.hard[a:b]);t=self.lt[a:b].astype(np.int64);v=t!=255;t[~v]=-100;l[k,:q]=t;lw[k,:q]=v*weight*(1+.5*self.hard[a:b])
   yield tuple(torch.from_numpy(v) for v in (x,y,m,l,lw)),ids
def dev_inputs():
 rows=json.load(open(D/'dev.rows.json')); wins=json.load(open(D/'dev.windows.json')); x=np.memmap(D/'dev.x.bin',mode='r',dtype='<u2').reshape(-1,6);sizes={}
 for row in rows:
  assert row['fold']==(int(row['sha'][:2],16)&1)
  for part in row['parts']:
   if 'runId' in part:sizes[part['runId']]=len(part['text'])
 assert sum(r['fold']==0 for r in rows)==165 and len(rows)==339
 return rows,wins,x,sizes
def dev_predict(m,dev,fold):
 rows,wins,x,sizes=dev;ids={p['runId'] for r in rows if r['fold']==fold for p in r['parts'] if 'runId'in p};out={i:np.full(sizes[i],-1e9,np.float32) for i in ids};groups=collections.defaultdict(list)
 for w in wins:
  if w['runId'] in ids:groups[w['pad']].append(w)
 with torch.inference_mode():
  for p,ws in groups.items():
   for a in range(0,len(ws),128):
    chunk=ws[a:a+128];xx=np.stack([x[w['offset']:w['offset']+p] for w in chunk]).astype(np.int64);z=m(torch.from_numpy(xx)).numpy()
    for k,w in enumerate(chunk):out[w['runId']][w['lo']:w['hi']]=z[k,w['lo']-w['start']:w['hi']-w['start']]
 return out
abbr=set('พ.ศ. ค.ศ. ร.ศ. ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค. ดร. นพ. พญ. ผศ. รศ. ศ. น. ม. กม. กก. ซม. อ. จ. ต. ฯลฯ'.split())
def post(tokens):
 out=[];i=0
 while i<len(tokens):
  t='';best=-1;bestText=''
  for j in range(i,min(i+10,len(tokens))):
   if any(x.isspace() for x in tokens[j]):break
   t+=tokens[j]
   if len(t)>10:break
   if t in abbr:best=j;bestText=t
  if best>=i:out.append(bestText);i=best+1
  else:out.append(tokens[i]);i+=1
 return out
def spans(tokens):
 i=0;o=set()
 for w in tokens:
  j=i+len(w.encode('utf-16-le'))//2
  if w.strip():o.add((i,j))
  i=j
 return o
def score(rows,out,fold,threshold):
 cnt={};tot=np.zeros(5,np.int64)
 for r in rows:
  if r['fold']!=fold:continue
  ts=[]
  for p in r['parts']:
   if 'runId' not in p:ts.extend(p['fixed']);continue
   z=out[p['runId']];b=[0]+[int(i) for i in np.flatnonzero((z>threshold)&np.array(p['allowed'],bool)) if i>0]+[len(p['text'])];ts.extend(p['text'][a:c] for a,c in zip(b,b[1:]))
  ts=post(ts);assert ''.join(ts)==r['text'];g=spans(r['gold']);a=spans(ts);v=np.array([len(a&g),len(a),len(g),int(a==g),1]);cnt.setdefault(r['source'],np.zeros(5,np.int64));cnt[r['source']]+=v;tot+=v
 f=lambda v:float(200*v[0]/(v[1]+v[2]))
 return {'threshold':threshold,'macro':float(np.mean([f(v) for v in cnt.values()])),'micro':f(tot),'exact':int(tot[3]),'rows':int(tot[4]),'sources':{k:{'f1':f(v),'rows':int(v[4])} for k,v in cnt.items()}}
def score_fit(m,dev):
 z=dev_predict(m,dev,0);return max((score(dev[0],z,0,th) for th in (-1,-.5,0,.5,1)),key=lambda d:(d['macro'],d['micro'],-abs(d['threshold'])))
def main():
 torch.manual_seed(SEED);np.random.seed(SEED);random.seed(SEED)
 data=Data();dev=dev_inputs();m=Net();opt=torch.optim.AdamW(m.parameters(),lr=.002,weight_decay=.01)
 cfg={'prepSha':sha(H/'prepared.json'),'devRowsSha':sha(D/'dev.rows.json'),'devWindowsSha':sha(D/'dev.windows.json'),'devSourceSha':sha(B/'arena-review-clean2/clean-dev-expanded.jsonl'),'threads':THREADS,'windowCharBudget':8192,'fitOnly':True}
 fp=fingerprint(D,pathlib.Path(__file__),SEED,BATCH,EPOCHS,cfg);start,best,best_state,best_dev,best_ep=restore(M,m,opt,fp)
 if best_state is not None:atom_torch(M/'best.pt',best_state)
 print('PARAMETERS',sum(p.numel() for p in m.parameters()),'BUCKETS', {p:len(v) for p,v in data.buckets.items()},flush=True)
 if (M/'held-report.json').exists():
  report=json.load(open(M/'held-report.json'));assert report['fingerprint']==fp and report['bestWeightsSha']==sha(M/'best.pt');print('REUSE FROZEN HELD REPORT',flush=True);return
 if (M/'frozen-fit.json').exists():
  freeze=json.load(open(M/'frozen-fit.json'));assert freeze['fingerprint']==fp and freeze['bestWeightsSha']==sha(M/'best.pt');m.load_state_dict(torch.load(M/'best.pt',map_location='cpu',weights_only=True));held=score(dev[0],dev_predict(m.eval(),dev,1),1,freeze['fit']['threshold']);atom_json(M/'held-report.json',freeze|{'held':held});print('HELD',json.dumps(held),flush=True);return
 t0=time.perf_counter();planned=EPOCHS;ep=start-1
 for ep in range(start,EPOCHS+1):
  m.train();t=time.perf_counter();nsteps=sum(math.ceil(len(v)/min(BATCH,max(64,8192//p))) for p,v in data.buckets.items())
  for g in opt.param_groups:g['lr']=.002*.82**(ep-1)
  for step,((x,y,mask,l,lw),ids) in enumerate(data.batches(SEED+ep)):
   opt.zero_grad(set_to_none=True);z,s=m(x,True);loss=(F.binary_cross_entropy_with_logits(z,y,reduction='none')*mask).sum()/mask.sum().clamp_min(1);ce=F.cross_entropy(s.transpose(1,2),l,ignore_index=-100,reduction='none');loss+=.35*(ce*lw).sum()/lw.sum().clamp_min(1);loss.backward();torch.nn.utils.clip_grad_norm_(m.parameters(),1);opt.step()
   if step%100==0:print('EPOCH',ep,'STEP',step,'LOSS',round(loss.item(),4),'SECONDS',round(time.perf_counter()-t,1),'TOTAL_STEPS',nsteps,flush=True)
   if ep==start and step==100:
    estimate=(time.perf_counter()-t)/101*nsteps
    planned=min(EPOCHS,max(ep,int((LIMIT-120)/estimate)+ep-1)); print('THROUGHPUT',round(estimate,1),'estimated_sec_per_epoch','planned_final_epoch',planned,flush=True)
  d=score_fit(m.eval(),dev);print('FIT',ep,json.dumps(d),'elapsed',round(time.perf_counter()-t,1),flush=True)
  if d['macro']>best:
   best=d['macro'];best_state=copy.deepcopy(m.state_dict());best_dev=d;best_ep=ep;atom_torch(M/'best.pt',best_state)
  save(M,m,opt,fp,ep,best,best_state,best_dev,best_ep)
  if ep>=planned or time.perf_counter()-t0+(time.perf_counter()-t)>LIMIT-90:break
 freeze={'bestEpoch':best_ep,'fit':best_dev,'bestWeightsSha':sha(M/'best.pt'),'fingerprint':fp,'completedEpochs':ep,'parameters':sum(p.numel() for p in m.parameters()),'note':'Only fit165 used for selection; held174 descriptive once after this freeze; no official data.'};atom_json(M/'frozen-fit.json',freeze)
 m.load_state_dict(best_state);held=score(dev[0],dev_predict(m.eval(),dev,1),1,best_dev['threshold']);atom_json(M/'held-report.json',freeze|{'held':held});print('HELD',json.dumps(held),flush=True)
if __name__=='__main__':main()
