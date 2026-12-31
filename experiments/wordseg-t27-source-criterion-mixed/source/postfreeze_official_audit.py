import pathlib,re,unicodedata,json,hashlib,collections
P=pathlib.Path('.');assert (P/'full-package-frozen.json').is_file()
cfg=json.load(open('full-package-frozen.json'));assert cfg['selection']=='full criterion-head chosen by independent fit only'
for f,h in cfg['files'].items():assert hashlib.sha256((P/'full-package'/f).read_bytes()).hexdigest()==h
B=P/'../../verification/benchmark';checks=json.load(open(B/'checksums.json'))
def norm(t):return re.sub(r'\s+','',unicodedata.normalize('NFC',t))
def lines(p):return (json.loads(l) for l in p.open())
sets=['tud','pud','ws160','vistec','bestdd','orchidndd','khm'];all_test=set();idx=collections.defaultdict(set);n=0;long=0
for k in sets:
 q=B/'data'/f'{k}.jsonl';assert hashlib.sha256(q.read_bytes()).hexdigest()==checks[q.name]
 for r in lines(q):
  s=norm(r['text']);all_test.add(s);n+=1
  if len(s)>=32:idx[s[:12]].add(s);long+=1
out={}
files={'train':'../../quality-t23-refine/train.jsonl','fit_and_held':'../../t18-repair-data/dev.jsonl','pseudo':'../../arena-distill/t21-pseudo-combined/pseudo-texts.jsonl'}
for name,f in files.items():
 q=P/f;stats=collections.Counter();source=collections.Counter()
 for r in lines(q):
  s=norm(r['text']);stats['rows']+=1
  if s in all_test:stats['exact']+=1;source[r['source']+':exact']+=1
  if any(s.startswith(x,j) for j in range(max(0,len(s)-31)) for x in idx.get(s[j:j+12],())):
   stats['containedFullRowMin32']+=1;source[r['source']+':contained']+=1
 out[name]={'rows':stats['rows'],'exact':stats['exact'],'containedFullRowMin32':stats['containedFullRowMin32'],'overlapBySource':source}
audit={'officialRows':n,'officialRowsMin32':long,'normalized':'NFC + remove whitespace','scope':'entire hard T23 rows + fit/held + vetted pseudo rows',**out}
(P/'full-official-audit-aggregate.json').write_text(json.dumps(audit,indent=2));print(audit,flush=True)
assert all(out[k]['exact']==0 and out[k]['containedFullRowMin32']==0 for k in out),'post-freeze overlap detected; do not evaluate/promote'
