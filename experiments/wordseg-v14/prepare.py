import pathlib,shutil,json,hashlib
D=pathlib.Path(__file__).resolve().parent;B=D.parent/'wordseg-v10/work';W=D/'work'
assert (B/'models/frozen.json').exists()
(W/'data').mkdir(parents=True,exist_ok=True)
for f in B.iterdir():
 if f.is_file():shutil.copy2(f,W/f.name)
for d in ['lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
lineage=json.load(open(W/'data/lineage.json'));lineage['V14']={'wordIntegrityLoss':0.4,'strongOnly':True,'formula':'1-P(exact span), boundary BCE remains, same training rows and labels'}
(W/'data/lineage.json').write_text(json.dumps(lineage,indent=2))
p=W/'train.py';s=p.read_text()
# Build per-window eligible complete gold spans once (including run edges).
s=s.replace("self.buckets={}","""self.buckets={}; self.wordspans=[]
  for i,r in enumerate(self.idx):
   a=r['start'];n=r['length'];g=self.runs[r['runId']]['gold'];nrun=self.runs[r['runId']]['n'];o=r['offset'];ok=[]
   if r['source'] not in ('wiki','wiki-new','tatoeba','talpco-weakword'):
    for lo,hi in zip(g[:-1],g[1:]):
     if lo<r['lo'] or hi>r['hi'] or lo<a or hi>a+n:continue
     # Exclude gold boundaries illegal/unobserved in this window.
     if lo!=0 and (lo-a>=n or not mm[o+lo-a]):continue
     if hi!=nrun and (hi-a>=n or not mm[o+hi-a]):continue
     ok.append((lo-a,hi-a,lo==0,hi==nrun))
   self.wordspans.append(ok)
""")
# p_start and p_end for run edges =1. Interior product via prefix sum of log(1-p).
# For end==n, pad one column for safe gather; interior prefix stop is end.
aux="""
def integrity_loss(logits,mask,idx,data):
 rows=[];starts=[];ends=[];left=[];right=[]
 for j,i in enumerate(idx):
  for a,b,l,r in data.wordspans[int(i)]:
   rows.append(j);starts.append(a);ends.append(b);left.append(l);right.append(r)
 if not rows:return logits.sum()*0
 row=torch.as_tensor(rows,dtype=torch.long);a=torch.as_tensor(starts,dtype=torch.long);b=torch.as_tensor(ends,dtype=torch.long)
 l=torch.as_tensor(left,dtype=torch.bool);r=torch.as_tensor(right,dtype=torch.bool)
 p=torch.sigmoid(logits).clamp(1e-5,1-1e-5)*(mask>0)
 # Prefix[k] = sum over positions <k. Internal boundary slots a+1..b-1.
 prefix=F.pad(torch.cumsum(torch.log1p(-p),dim=1),(1,0))
 padded=F.pad(p,(0,1))
 pa=torch.where(l,torch.ones_like(padded[row,a]),padded[row,a])
 pb=torch.where(r,torch.ones_like(padded[row,b]),padded[row,b])
 exact=pa*pb*torch.exp(prefix[row,b]-prefix[row,a+1])
 return (1-exact).mean()
"""
s=s.replace("def fit(mode,train,dev):",aux+"\ndef fit(mode,train,dev):")
s=s.replace("if morph is not None and ak.sum()>0:","loss=loss+.4*integrity_loss(logits,mask,idx,train)\n   if morph is not None and ak.sum()>0:")
p.write_text(s)
print('V14 same data, word integrity objective prepared')
