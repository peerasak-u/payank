"""Unchanged official scorer. Post-freeze narrow exact overlap audit."""
import sys,pathlib,json,re,unicodedata,hashlib,os
D=pathlib.Path(os.environ.get('BENCHMARK_DIR','benchmark')).resolve();sys.path.insert(0,str(D))
from thaiws import load_set,read_jsonl,word_counts,boundary_counts,f1
def norm(x):return re.sub(r'\s+','',unicodedata.normalize('NFC',x))
corp={}
for source in ['train','dev']:
 for l in open('data/'+source+'.jsonl'):
  r=json.loads(l);corp.setdefault(source+':'+r['source'],set()).add(norm(r['text']))
want=json.load(open(D/'checksums.json'));names=sys.argv[1:]
for n in names:
 p=D/'data'/(n+'.jsonl');assert hashlib.sha256(p.read_bytes()).hexdigest()==want[p.name],p
manifest=json.load(open('models/frozen.json'));models=[r['id'] for r in manifest['dev']['results']]+['gap']
audit={};out={m:{'sets':{}} for m in models}
for name in names:
 rows=load_set(name);audit[name]={k:sum(norm(r['text']) in v for r in rows) for k,v in corp.items()};clean=[i for i,r in enumerate(rows) if not any(norm(r['text']) in c for c in corp.values())]
 for m in models:
  pred=read_jsonl(pathlib.Path('predictions')/m/(name+'.jsonl'))
  assert [p['id'] for p in pred]==[r['id'] for r in rows]
  assert all(''.join(p['tokens'])==r['text'] for r,p in zip(rows,pred))
  wc=word_counts(rows,pred);bc=boundary_counts(rows,pred)
  out[m]['sets'][name]={'lines':len(rows),'word_f1':round(float(f1(wc.sum(0))),2),'boundary_f1':round(float(f1(bc.sum(0))),2),'clean_lines':len(clean),'clean_word_f1':round(float(f1(wc[clean].sum(0))),2)}
for m,r in out.items():
 for k in ['word_f1','boundary_f1','clean_word_f1']:r['avg_'+k]=round(sum(x[k] for x in r['sets'].values())/len(names),2)
 print(m,r['avg_word_f1'],r['avg_boundary_f1'],r['avg_clean_word_f1'],flush=True)
print('overlap',audit)
pathlib.Path('models/results-benchmark.json').write_text(json.dumps(out,indent=2))
pathlib.Path('models/overlap.json').write_text(json.dumps(audit,indent=2))
