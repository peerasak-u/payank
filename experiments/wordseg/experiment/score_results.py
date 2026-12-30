"""Use benchmark authors' unchanged metric functions; no gold used to train or tune."""
import sys,json,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'benchmark'))
from thaiws import load_set,read_jsonl,word_counts,boundary_counts,f1
freeze=json.loads((ROOT/'experiment/models/frozen.json').read_text())
names=sys.argv[1:]; r={}
for model in freeze['ids']+['intl']:
 d={}
 for name in names:
  rows=load_set(name)
  pred=read_jsonl(ROOT/'predictions'/model/(name+'.jsonl'))
  assert [p['id'] for p in pred]==[x['id'] for x in rows]
  assert all(''.join(p['tokens'])==x['text'] for x,p in zip(rows,pred))
  d[name]={'lines':len(rows),'word_f1':round(float(f1(word_counts(rows,pred).sum(0))),2),'boundary_f1':round(float(f1(boundary_counts(rows,pred).sum(0))),2)}
 r[model]={'sets':d,'average_word_f1':round(sum(x['word_f1'] for x in d.values())/len(d),2),'average_boundary_f1':round(sum(x['boundary_f1'] for x in d.values())/len(d),2)}
 print(model,r[model],flush=True)
(ROOT/'experiment/models/results-benchmark.json').write_text(json.dumps(r,indent=2))
