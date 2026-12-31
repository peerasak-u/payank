import pathlib,json,hashlib,unicodedata,re,collections
assert pathlib.Path('models/frozen.json').is_file()
bench=pathlib.Path('../verification/benchmark');checks=json.load(open(bench/'checksums.json'));norm=lambda x:re.sub(r'\s+','',unicodedata.normalize('NFC',x))
rows=json.load(open('../arena-t24-profile/contrast-abbr/rows-private.json'));s=[norm(r['text']) for r in rows if r['split']!='held'];idx=collections.defaultdict(set);exact=set()
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 f=bench/'data'/f'{n}.jsonl';assert hashlib.sha256(f.read_bytes()).hexdigest()==checks[f.name]
 for l in f.open():
  t=norm(json.loads(l)['text']);exact.add(t)
  if len(t)>=32:idx[t[:12]].add(t)
n_exact=sum(r in exact for r in s);n_contained=sum(any(any(r.startswith(v,i) for v in idx.get(r[i:i+12],())) for i in range(max(0,len(r)-31))) for r in s)
out={'checkedTrainFit':len(s),'exact':n_exact,'containedFullRowMin32':n_contained};print(out);pathlib.Path('models/contrast-overlap.json').write_text(json.dumps(out));assert n_exact==n_contained==0
