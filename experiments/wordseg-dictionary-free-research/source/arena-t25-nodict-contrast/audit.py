"""Run only after freeze, never extract test examples for training."""
import pathlib,json,hashlib,os,sys,re,unicodedata
assert pathlib.Path('models/frozen.json').exists(),'freeze first'
D=pathlib.Path(os.environ.get('BENCHMARK_DIR','benchmark')).resolve()
def norm(t):return re.sub(r'\s+','',unicodedata.normalize('NFC',t))
corp={}
for src in ['train','dev']:
 for l in open('data/'+src+'.jsonl'):
  r=json.loads(l);corp.setdefault(src+':'+r['source'],set()).add(norm(r['text']))
for l in open('../arena-distill/t21-pseudo-combined/pseudo-texts.jsonl'):
 r=json.loads(l);corp.setdefault('pseudo:'+r['source'],set()).add(norm(r['text']))
wanted=json.load(open(D/'checksums.json'));names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm'];out={}
for n in names:
 p=D/'data'/(n+'.jsonl');assert hashlib.sha256(p.read_bytes()).hexdigest()==wanted[p.name],p
 rows=[norm(json.loads(l)['text']) for l in p.open() if l.strip()]
 out[n]={k:sum(t in v for t in rows) for k,v in corp.items()}
print(json.dumps(out,indent=2));pathlib.Path('models/overlap.json').write_text(json.dumps(out,indent=2))
if any(n for v in out.values() for n in v.values()):sys.exit('Exact normalized overlap. Do not promote these weights.')
print('PASS: zero exact normalized train/dev overlaps against all seven official test sets')
