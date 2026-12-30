from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v16/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in B.iterdir():
 if f.is_file():shutil.copy2(f,W/f.name)
for d in ['lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
p=W/'train.py';s=p.read_text();old='z=torch.cat((c,l,r,sy,a,b),-1).transpose(1,2).contiguous()';new="""if self.training:
   # Drop a whole hashed embedding at individual positions, preserve character and position inputs.
   l=l*F.dropout(torch.ones_like(l[:,:,:1]),p=.15,training=True);r=r*F.dropout(torch.ones_like(r[:,:,:1]),p=.15,training=True);sy=sy*F.dropout(torch.ones_like(sy[:,:,:1]),p=.15,training=True)
  z=torch.cat((c,l,r,sy,a,b),-1).transpose(1,2).contiguous()"""
assert old in s;s=s.replace(old,new);p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V22']={'hashedEmbeddingTokenDropout':.15,'characterAndPositionalUnchanged':True,'sameV16TrainingDataAndWeights':True}
(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V22 same V16 data/weights, fixed .15 feature dropout')
