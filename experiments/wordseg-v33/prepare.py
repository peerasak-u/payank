from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v23/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in B.iterdir():
 if f.is_file():shutil.copy2(f,W/f.name)
for d in ['lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for n in ['train.jsonl','dev.jsonl','lineage.json']:shutil.copy2(B/'data'/n,W/'data'/n)
p=W/'features.mjs';s=p.read_text().replace('FEATURES=6','FEATURES=8')
old='a[at+2]=hashed(\'R\'+text.slice(i,i+3)+(i+3>n?\'#\':\'\'));'
new=old+"\n  a[at+6]=hashed('LB'+(i<1?'#':'')+text.slice(Math.max(0,i-1),i+1));a[at+7]=hashed('RB'+text.slice(i,i+2)+(i+2>n?'#':''));"
assert old in s;s=s.replace(old,new);p.write_text(s)
p=W/'train.py';s=p.read_text().replace('nn.Conv1d(80,32','nn.Conv1d(112,32').replace('z=torch.cat((c,l,r,sy,a,b),-1)','lb=self.ngram(x[:,:,6]);rb=self.ngram(x[:,:,7]);z=torch.cat((c,l,r,sy,a,b,lb,rb),-1)').replace("reshape(-1,6)","reshape(-1,8)").replace("size,6)","size,8)")
assert 'reshape(-1,8)' in s and 'size,8)' in s;p.write_text(s)
p=W/'runtime.mjs';s=p.read_text().replace('32,80,3','32,112,3').replace('32,80,5','32,112,5').replace('n*80','n*112').replace('o=j*80','o=j*112').replace('conv(e,n,80,32','conv(e,n,112,32')
old="embed(w['pos.weight'],x[at+5],4,e,o+76);"
new=old+"embed(w['ngram.weight'],x[at+6],16,e,o+80);embed(w['ngram.weight'],x[at+7],16,e,o+96);"
assert old in s;s=s.replace(old,new);p.write_text(s)
# All scripts that reshape x to fixed six feature columns must honor FEATURES=8.
for n in ['dev_logits.py']:
 p=W/n;s=p.read_text().replace('reshape(-1,6)','reshape(-1,8)').replace('size,6)','size,8)');p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V33']={'inputFeatures':8,'sharedHashBigramAndTrigram':True,'sameV23TextWordLabelsWeights':True};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V33 multi-scale features prepared')
