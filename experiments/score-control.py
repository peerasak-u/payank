"""Unchanged official OpenThai scorer. Data snapshot verification via audit.py."""
import pathlib,sys,json,os,hashlib
D=pathlib.Path(os.environ.get('BENCHMARK_DIR','benchmark')).resolve();sys.path.insert(0,str(D))
from thaiws import load_set,read_jsonl,word_counts,boundary_counts,f1
assert pathlib.Path('models/frozen.json').exists()
want=json.load(open(D/'checksums.json'));names=sys.argv[1:]
for name in names:
 p=D/'data'/(name+'.jsonl');assert hashlib.sha256(p.read_bytes()).hexdigest()==want[p.name],p
out={}
control=os.environ['PAYANK_FROZEN_VARIANT'];assert control in [v['id'] for v in json.load(open('models/frozen.json'))['variants']]
for m in [control]:
 r={'sets':{}}; raw={'word_f1':[],'boundary_f1':[]}
 for n in names:
  rows=load_set(n);pred=read_jsonl(pathlib.Path('predictions')/m/(n+'.jsonl'))
  assert [p['id'] for p in pred]==[x['id'] for x in rows]
  assert all(''.join(p['tokens'])==x['text'] for p,x in zip(pred,rows))
  w=word_counts(rows,pred);b=boundary_counts(rows,pred)
  wf=float(f1(w.sum(0)));bf=float(f1(b.sum(0)));raw['word_f1'].append(wf);raw['boundary_f1'].append(bf)
  r['sets'][n]={'lines':len(rows),'word_f1':round(wf,2),'boundary_f1':round(bf,2),'word_f1_unrounded':wf,'boundary_f1_unrounded':bf}
 for k in ['word_f1','boundary_f1']:
  r['avg_'+k+'_unrounded']=sum(raw[k])/len(names)
  r['avg_'+k]=round(sum(v[k] for v in r['sets'].values())/len(names),2)
 out[m]=r;print(m,r['avg_word_f1'],r['avg_boundary_f1'],flush=True)
pathlib.Path('models/results-'+control+'-benchmark.json').write_text(json.dumps(out,indent=2))
