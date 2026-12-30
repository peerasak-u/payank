from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v23/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in ['train.py','features.mjs','runtime.mjs','audit.py','score.py','model.mjs','dev_logits.py']:shutil.copy2(B/f,W/f)
for d in ['payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
p=W/'train.py';s=p.read_text()
a=s.index('class Segmenter(nn.Module):');b=s.index('\ndef records(',a)
s=s[:a]+"""class Segmenter(nn.Module):
 def __init__(self,mode='dilated'):
  super().__init__();self.mode=mode;self.use_sy=True
  self.char=nn.Embedding(130,12,padding_idx=0)
  self.ngram=nn.Embedding(1025,8,padding_idx=0)
  self.syllable=nn.Embedding(1025,8,padding_idx=0)
  self.pos=nn.Embedding(10,4,padding_idx=0)
  self.conv3=nn.Conv1d(44,16,3,padding=1)
  self.conv5=nn.Conv1d(44,16,5,padding=2)
  self.blocks=nn.ModuleList([nn.Conv1d(32,32,3,padding=d,dilation=d) for d in (1,2,4,8)])
  self.proj=nn.Linear(64,24);self.out=nn.Linear(24,1)
 def forward(self,x,aux=False):
  def reduce(y):return torch.where(y>0,(y-1)%1024+1,y)
  c=self.char(x[:,:,0]);l=self.ngram(reduce(x[:,:,1]));r=self.ngram(reduce(x[:,:,2]));sy=self.syllable(reduce(x[:,:,3]));a=self.pos(x[:,:,4]);b=self.pos(x[:,:,5])
  z=torch.cat((c,l,r,sy,a,b),-1).transpose(1,2).contiguous()
  v=torch.cat((F.relu(self.conv3(z)),F.relu(self.conv5(z))),1).transpose(1,2).contiguous()
  h=v.transpose(1,2).contiguous()
  for layer in self.blocks:h=h+F.relu(layer(h))*.5
  h=h.transpose(1,2).contiguous()
  u=F.relu(self.proj(torch.cat((v,h),-1)));w=self.out(u).squeeze(-1)
  return (w,None) if aux else w
"""+s[b:]
p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V25']={'smallIndependentCNN':'1024 hash, char12, ngram/syllable8, 32 channels, 4 dilation, 24 projection','sameV23WordLabelsAndWeights':True};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V25 independent small CNN prepared')
