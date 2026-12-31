import json, pathlib, re, random, numpy as np, torch, hashlib
from torch import nn
from torch.nn import functional as F
torch.set_num_threads(4);torch.set_num_interop_threads(1);torch.manual_seed(2424)
rng=np.random.default_rng(2424);P=pathlib.Path('../..');source=P/'quality-t22-targeted/train.jsonl'
W=8;V=129
TH=re.compile(r'[ก-ฮะ-ฺเ-๎]+')
def rawruns(text):
 for m in TH.finditer(text):
  if len(m.group())>1:yield np.array([ord(c)-0xe00+1 for c in m.group()],dtype=np.uint8)
def contexts(seq):
 a=np.pad(seq,(W,0));return np.lib.stride_tricks.sliding_window_view(a,W+1)[:len(seq),:W]
class LM(nn.Module):
 def __init__(self):
  super().__init__();self.e=nn.Embedding(V,12,padding_idx=0);self.d=nn.Embedding(2,4);self.h=nn.Linear(W*12+4,32);self.out=nn.Linear(32,V)
 def forward(self,x,d,features=False):
  h=torch.tanh(self.h(torch.cat((self.e(x).flatten(1),self.d(d)),1)));z=self.out(h)
  return (z,h) if features else z
def build():
 xs=[];ys=[];ds=[]
 with source.open() as f:
  for line in f:
   r=json.loads(line)
   for s in rawruns(r['text']):
    for d,seq in enumerate([s,s[::-1]]):
     x=contexts(seq);sel=rng.random(len(seq))<.18
     if np.any(sel):xs.append(x[sel]);ys.append(seq[sel]);ds.append(np.full(len(seq[sel]),d,np.uint8))
 X=np.concatenate(xs);Y=np.concatenate(ys);D=np.concatenate(ds)
 # deterministic max sample, no dev involvement
 ii=rng.permutation(len(Y))[:750000];return X[ii],Y[ii],D[ii]
if __name__=='__main__':
 X,Y,D=build();print('raw training examples',len(Y),flush=True)
 x,y,d=(torch.from_numpy(v.astype(np.int64)) for v in (X,Y,D))
 m=LM();opt=torch.optim.AdamW(m.parameters(),lr=.004,weight_decay=.001)
 for ep in range(5):
  perm=rng.permutation(len(y));loss=0.
  for start in range(0,len(y),2048):
   ii=torch.from_numpy(perm[start:start+2048]);z=m(x[ii],d[ii]);l=F.cross_entropy(z,y[ii]);opt.zero_grad();l.backward();opt.step();loss+=l.item()*len(ii)
  print('epoch',ep+1,'train NLL',loss/len(y),flush=True)
 torch.save(m.state_dict(),'lm.pt')
 print('weights',sum(x.numel() for x in m.parameters()),'source sha',hashlib.sha256(source.read_bytes()).hexdigest(),flush=True)
