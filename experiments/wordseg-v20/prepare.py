from pathlib import Path
import shutil,json
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v16/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in B.iterdir():
 if f.is_file():shutil.copy2(f,W/f.name)
for d in ['payank','lex']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
# original raw rows unchanged; regenerate train data indices after corrections
for f in ['train.jsonl','dev.jsonl','lineage.json']:shutil.copy2(B/'data'/f,W/'data'/f)
shutil.copy2(D/'correct.mjs',W/'correct.mjs')
p=W/'prepare.mjs';s=p.read_text()
old="new Set();for(let i=1;i<n;i++)"
new="new Set();if(name==='train'&&r.correctedCompoundRanges)for(const range of r.correctedCompoundRanges)for(const pos of range.removed)if(pos>run.start&&pos<run.end)amb.delete(pos-run.start);for(let i=1;i<n;i++)"
assert old in s;s=s.replace(old,new);p.write_text(s)
p=W/'freeze-v6.mjs';s=p.read_text().replace("'data/train.index.jsonl'","'data/train.index.jsonl','data/compound-correction.json','correct.mjs'");p.write_text(s)
print('V20 prepared')
