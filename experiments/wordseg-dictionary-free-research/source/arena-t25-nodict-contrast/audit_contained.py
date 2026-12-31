import pathlib,json,hashlib,os,unicodedata,collections
p=pathlib.Path('.');assert (p/'models/frozen.json').is_file();D=pathlib.Path(os.environ['BENCHMARK_DIR'])
norm=lambda s:''.join(c for c in unicodedata.normalize('NFC',s) if not c.isspace())
checks=json.load(open(D/'checksums.json'));idx=collections.defaultdict(set);seen=0
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 q=D/'data'/(n+'.jsonl');assert hashlib.sha256(q.read_bytes()).hexdigest()==checks[q.name]
 for l in q.open():
  s=norm(json.loads(l)['text'])
  if len(s)>=32:idx[s[:12]].add(s);seen+=1
matches=0;checked=0
for f in ['data/train.jsonl','../arena-distill/t21-pseudo-combined/pseudo-texts.jsonl']:
 for l in open(f):
  r=json.loads(l)
  if not any(x in r['source'] for x in ('wiki-repaired','lotusdis-continuous','aya-original','reviewed-stage4','reviewed-stage5','authored-t22','authored-t23')):continue
  s=norm(r['text']);checked+=1
  for j in range(max(0,len(s)-31)):
   if any(s.startswith(x,j) for x in idx.get(s[j:j+12],())):matches+=1;break
out={'checkedRepairedRows':checked,'officialRowsMin32Chars':seen,'containedFullOfficialRowsMatched':matches,'minNormalizedChars':32,'note':'Post-freeze exact contained official row check on new restored paragraphs only, aggregate no row identifiers. Exact row audit separate.'}
(p/'models/contained-overlap-summary.json').write_text(json.dumps(out,indent=2));print(out)
assert matches==0,'Contained official input detected; reject candidate'
