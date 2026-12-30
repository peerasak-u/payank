"""Run only after freeze: check source isolation before costly evaluation.
No returned benchmark sentences, no training selection or sample filtering.
"""
import pathlib,json,re,unicodedata,os,hashlib,sys
assert pathlib.Path('models/frozen.json').is_file(),'freeze before audit'
D=pathlib.Path(os.environ.get('BENCHMARK_DIR','benchmark')).resolve()
def norm(s):return re.sub(r'\s+','',unicodedata.normalize('NFC',s))
corp={}
for s in ['train','dev']:
 for l in open('data/'+s+'.jsonl'):
  r=json.loads(l);corp.setdefault(s+':'+r['source'],set()).add(norm(r['text']))
sets=['tud','pud','ws160','vistec','bestdd','orchidndd','khm'];want=json.load(open(D/'checksums.json'))
out={}
for name in sets:
 p=D/'data'/(name+'.jsonl');assert hashlib.sha256(p.read_bytes()).hexdigest()==want[p.name],p
 x=[norm(json.loads(l)['text']) for l in p.open() if l.strip()]
 out[name]={k:sum(t in v for t in x) for k,v in corp.items()}
print(json.dumps(out,indent=2))
if any(x for a in out.values() for x in a.values()):sys.exit('Exact overlap detected. Stop evaluation; exclude entire implicated source before a corrective fit.')
print('PASS: zero exact normalized source train/dev overlaps in all seven checked test sets')
