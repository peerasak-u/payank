from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v25/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in ['train.py','features.mjs','runtime-small.mjs','dev_logits.py']:shutil.copy2(B/f,W/f)
for d in ['payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
p=W/'train.py';s=p.read_text().replace('SEED=52078','SEED=20261231');assert 'SEED=20261231' in s;p.write_text(s)
l=json.load(open(W/'data/lineage.json'));l['V35']={'smallSeed':20261231,'identicalV25SmallArchitectureAndV23CleanData':True};(W/'data/lineage.json').write_text(json.dumps(l,indent=2))
print('V35 alternate small initialization prepared')
