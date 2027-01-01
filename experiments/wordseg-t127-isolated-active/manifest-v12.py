"""Complete raw-text exact and full-row containment leakage check, no benchmark labels read for any metric or training."""
import pathlib,json,hashlib,re,collections,sys,os
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));target=pathlib.Path(sys.argv[1]);name=sys.argv[2]
norm=lambda t:re.sub(r'\s+','',t)
rows=list(map(json.loads,target.read_text().splitlines()));assert all(r['partition']=='train'for r in rows)
train={};bad=collections.Counter();hists=collections.Counter()
for r in rows:
 raw=r['text'];s=norm(raw);assert ''.join(r['tokens'])==''.join(r['longTokens'])==raw
 def cuts(a):
  i=0;c=set()
  for t in a:
   if not t:bad['empty']+=1
   if t.strip()and any(q.isspace()for q in t):bad['crossWhitespace']+=1
   i+=len(t.encode('utf-16-le'))//2;c.add(i)
  return c
 a=cuts(r['tokens']);b=cuts(r['longTokens'])
 if not b<=a:bad['nonNested']+=1
 if s in train:bad['duplicateNormalizedText']+=1
 train[s]=r['id'];hists[str(r.get('source','unknown'))]+=1
# Read held texts only; official file checksums pinned. Do not load annotation fields beyond JSON fields necessary for source text.
held={};checks=json.loads((R/'verification/benchmark/checksums.json').read_text())
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 p=R/'verification/benchmark/data'/f'{n}.jsonl';assert hashlib.sha256(p.read_bytes()).hexdigest()==checks[p.name]
 for l in p.open():held.setdefault(norm(json.loads(l)['text']),set()).add('official')
for l in (R/'t18-repair-data/dev.jsonl').open():held.setdefault(norm(json.loads(l)['text']),set()).add('previous-independent')
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context']:
 f=W/d/'dataset-final-private.jsonl'
 if not f.exists():continue
 for l in f.open():
  r=json.loads(l)
  if r['partition']!='train':held.setdefault(norm(r['text']),set()).add(d)
for l in (W/'payank-t84-context-diversity/diagnostic-partial-private.jsonl').open():held.setdefault(norm(json.loads(l)['text']),set()).add('T84-partial-diagnostic')
for l in (W/'payank-t92-contrast-coverage/diagnostic-partial-private.jsonl').open():held.setdefault(norm(json.loads(l)['text']),set()).add('T92-partial-diagnostic')
for r in json.loads((W/'payank-t99-long-lexical-coverage/raw-map-private.json').read_text()).values():
 if r['partition']!='train':held.setdefault(norm(r['text']),set()).add('T99-frozen-raw')
for l in (W/'payank-t99-long-lexical-coverage/diagnostic-partial-private.jsonl').open():held.setdefault(norm(json.loads(l)['text']),set()).add('T99-partial-diagnostic')
for r in json.loads((W/'payank-t109-name-context/raw-map-private.json').read_text()).values():
 if r['partition']!='train':held.setdefault(norm(r['text']),set()).add('T109-frozen-raw')
for l in (W/'payank-t109-name-context/diagnostic-partial-private.jsonl').open():held.setdefault(norm(json.loads(l)['text']),set()).add('T109-partial-diagnostic')
exact=set(train)&set(held);contains=set();contained=set();idx=collections.defaultdict(set)
for s in held:
 if len(s)>=32:idx[s[:12]].add(s)
for s in train:
 if any(s.startswith(x,i)for i in range(max(0,len(s)-31))for x in idx.get(s[i:i+12],())):contains.add(s)
idx=collections.defaultdict(set)
for s in train:
 if len(s)>=32:idx[s[:12]].add(s)
for h in held:
 for i in range(max(0,len(h)-31)):
  for s in idx.get(h[i:i+12],()):
   if h.startswith(s,i):contained.add(s)
# Store only train row IDs requiring quarantine, not evaluation content.
blocked=exact|contains|contained;private=[{'id':train[s],'reason':('exact'if s in exact else'contains'if s in contains else'contained')}for s in blocked]
(P/f'{name}-leakage-private.json').write_text(json.dumps(private,ensure_ascii=False))
report={'scope':'Immutable train-only corpus version manifest. Exact normalized and substantial full-row containment both directions vs pinned official raw texts and every prior independent fit/held raw reference. No labels used for exclusion; no claim exhaustive paraphrase dedupe. Token reconstruction/nesting/whitespace checked, legal positions separate.','version':name,'rows':len(rows),'chars':sum(len(r['text'])for r in rows),'sources':dict(hists),'shortMaskPositions':sum(len(r.get('shortMaskPositions',r.get('maskPositions',[])))for r in rows),'longMaskPositions':sum(len(r.get('longMaskPositions',r.get('maskPositions',[])))for r in rows),'invariantFailures':dict(bad),'rawOverlap':{'exact':len(exact),'contains':len(contains),'contained':len(contained),'blockedRows':len(blocked)},'trainFileSha256':hashlib.sha256(target.read_bytes()).hexdigest(),'rubricSha256':hashlib.sha256((W/'payank-t65-quality-gate/RUBRIC-v2.md').read_bytes()).hexdigest()}
(P/f'{name}-manifest-aggregate.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
