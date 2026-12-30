from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v23/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in B.iterdir():
 if f.is_file():shutil.copy2(f,W/f.name)
for d in ['lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for n in ['train.jsonl','dev.jsonl','lineage.json']:shutil.copy2(B/'data'/n,W/'data'/n)
print('V30 prepared')
