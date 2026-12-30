from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v23/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in B.iterdir():
 if f.is_file():shutil.copy2(f,W/f.name)
for d in ['lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
p=W/'train.py';s=p.read_text()
old="loss=(F.binary_cross_entropy_with_logits(logits,y,reduction='none')*mask).sum()/mask.sum().clamp(min=1)"
new="""if epoch>=3:
    scale=torch.as_tensor([.35 if train.idx[int(j)]['source'] in ('wiki','tatoeba','talpco-weakword') else 1.0 for j in idx],dtype=mask.dtype).unsqueeze(1)
    mask=mask*scale
   loss=(F.binary_cross_entropy_with_logits(logits,y,reduction='none')*mask).sum()/mask.sum().clamp(min=1)"""
assert old in s;s=s.replace(old,new);p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V28']={'weakCurriculum':{'epochs1-2':1,'epochs3-4':.35},'sameV23TextsLabelsAndFeatures':True};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V28 weak supervision curriculum prepared')
