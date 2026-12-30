"""Original benchmark metrics, with separate exact-overlap audit (post-freeze only)."""
import sys, pathlib,json,hashlib,unicodedata, re,os
D=pathlib.Path(os.environ.get('BENCHMARK_DIR','../benchmark')).resolve();sys.path.insert(0,str(D))
from thaiws import load_set,read_jsonl,word_counts,boundary_counts,f1
def norm(x):return re.sub(r'\s+','',unicodedata.normalize('NFC',x))
def read(p):return [json.loads(l) for l in pathlib.Path(p).read_text().splitlines() if l.strip()]
dev=json.loads(pathlib.Path('models/frozen.json').read_text())
# Pre-evaluation source audit. Do not feed detected overlaps back into fit.
corp={n:{norm(x['text']) for x in read('data/'+n+'.jsonl')} for n in ['train-v1','train-new','wiki','dev-v1','dev-new']}
corp['dev-manual']={norm(s.replace('|','')) for s in pathlib.Path('data/dev-manual.txt').read_text().splitlines()}
want=json.loads((D/'checksums.json').read_text());names=sys.argv[1:]
for n in names:
 p=D/'data'/(n+'.jsonl');assert hashlib.sha256(p.read_bytes()).hexdigest()==want[p.name],p
models=[x['id'] for x in dev['development']['results']]+['span','structured']
audit={};out={m:{'sets':{}} for m in models}
for name in names:
 rows=load_set(name);matches={k:sum(norm(x['text']) in v for x in rows) for k,v in corp.items()};audit[name]=matches
 clean=[i for i,x in enumerate(rows) if not any(norm(x['text']) in v for v in corp.values())]
 for model in models:
  pred=read_jsonl(pathlib.Path('predictions')/model/(name+'.jsonl'))
  assert [p['id'] for p in pred]==[x['id'] for x in rows]
  assert all(''.join(p['tokens'])==x['text'] for x,p in zip(rows,pred))
  wc=word_counts(rows,pred);bc=boundary_counts(rows,pred)
  out[model]['sets'][name]={'lines':len(rows),'word_f1':round(float(f1(wc.sum(0))),2),'boundary_f1':round(float(f1(bc.sum(0))),2),'clean_lines':len(clean),'clean_word_f1':round(float(f1(wc[clean].sum(0))),2)}
for model,summary in out.items():
 for kind in ['word_f1','boundary_f1','clean_word_f1']:summary['avg_'+kind]=round(sum(r[kind] for r in summary['sets'].values())/len(names),2)
 print(model,summary,flush=True)
print('overlap audit',audit)
pathlib.Path('models/results-benchmark.json').write_text(json.dumps(out,indent=2));pathlib.Path('models/overlap.json').write_text(json.dumps(audit,indent=2))
