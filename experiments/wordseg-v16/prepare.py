from pathlib import Path
import shutil,json,statistics,collections
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v10/work';W=D/'work';(W/'data').mkdir(parents=True,exist_ok=True)
for f in B.iterdir():
 if f.is_file():shutil.copy2(f,W/f.name)
for d in ['lex','payank']:shutil.copytree(B/d,W/d,dirs_exist_ok=True)
for f in (B/'data').iterdir():
 if f.is_file():shutil.copy2(f,W/'data'/f.name)
# Effective mass computed from actual independently labeled train rows only.
rows=[json.loads(l) for l in (W/'data/train.jsonl').open()];mass=collections.defaultdict(float)
for r in rows:mass[r['source']]+=len(r['text'])*r['weight']
med=statistics.median(mass.values());mult={s:max(.6,min(2.,(med/m)**.35)) for s,m in mass.items()}
renorm=sum(mass.values())/sum(m*mult[s] for s,m in mass.items());mult={s:m*renorm for s,m in mult.items()}
# Maintain exact train/dev text and word-label bytes, only per-window optimization weights.
p=W/'data/train.index.jsonl';q=p.with_suffix('.tmp')
with p.open() as f,q.open('w') as o:
 for l in f:
  r=json.loads(l);r['weight']*=mult[r['source']];o.write(json.dumps(r,separators=(',',':'))+'\n')
q.replace(p)
lineage=json.load(open(W/'data/lineage.json'));lineage['V16']={'sourceMass':mass,'multiplier':mult,'formula':'clip((median/mass)^.35,.6,2), normalize weighted char mass','sameTextWordLabels':True}
(W/'data/lineage.json').write_text(json.dumps(lineage,indent=2))
f=W/'freeze-v6.mjs';s=f.read_text();s=s.replace("'data/train.jsonl','data/dev.jsonl'","'data/train.jsonl','data/dev.jsonl','data/train.index.jsonl'")
f.write_text(s)
print('V16 source multipliers',json.dumps(mult))
