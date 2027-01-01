"""Post-selection, pre-model raw-only overlap audit. Narrow candidate eligibility; never inspect labels/predictions.
Previously frozen T159 raw map remains permanently reserved even if a row is removed from scoring."""
import pathlib,json,collections,hashlib,unicodedata,re,os
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','./payank-workdir'))
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s));grams=lambda s:{s[i:i+5]for i in range(max(0,len(s)-4))}
def load(p):return json.loads(p.read_text())
T157=W/'payank-t157-natural-train';T159=W/'payank-t159-wisesight-human-reserve'
maps={'T157':load(T157/'raw-map-private.json'),'T159':load(T159/'held-raw-map-private.json')}
class Check:
 def __init__(self,m):
  self.ids=list(m);self.s=[norm(m[i]['text'])for i in self.ids];self.g=list(map(grams,self.s));self.idx=collections.defaultdict(list);self.bad={};self.refs=collections.Counter()
  for i,g in enumerate(self.g):
   for v in g:self.idx[v].append(i)
 def scan(self,text,source):
  self.refs[source]+=1;q=norm(text);h=grams(q)
  hits=collections.Counter(i for v in h for i in self.idx.get(v,())if i not in self.bad)
  for i,n in hits.items():
   s=self.s[i];g=self.g[i];u=len(g|h)
   if s==q or(min(len(s),len(q))>=12 and (s in q or q in s))or(u and n/u>=.80)or(min(len(g),len(h))>=12 and n/min(len(g),len(h))>=.95 and min(len(g),len(h))/max(len(g),len(h))>=.6):self.bad[i]=source
  if len(q)<5:
   for i,s in enumerate(self.s):
    if s==q:self.bad.setdefault(i,source)
 def excluded(self):return{self.ids[i]:v for i,v in self.bad.items()}
c={k:Check(v)for k,v in maps.items()}
def scan_both(t,src):
 for q in c.values():q.scan(t,src)
# Verify ALL historical fit cohorts from model evaluator, including prior rejected raw where raw batches available.
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context']:
 for l in (W/d/'dataset-final-private.jsonl').open():scan_both(json.loads(l)['text'],'historical-final')
 for p in (W/d).glob('raw-batch-*.jsonl'):
  for l in p.open():
   r=json.loads(l)
   if 'text'in r:scan_both(r['text'],'historical-raw')
 p=W/d/'raw-map-private.json'
 if p.exists():
  for r in load(p).values():
   if 'text'in r:scan_both(r['text'],'historical-map')
# Prior legacy rowIndex maps may omit text. Recover only raw field from known source, verify digest.
prior={}
for k in [58,59,72,77,88,98,116,143]:
 d=next(x for x in W.glob('payank-t'+str(k)+'-*')if x.is_dir()and(x/'raw-map-private.json').exists())
 for r in load(d/'raw-map-private.json').values():
  i=r['rowIndex'];prior.setdefault(i,set()).add(r.get('textSha256'))
source=R/'quality-t23-refine/train.jsonl';found=0
for i,l in enumerate(source.open()):
 if i not in prior:continue
 t=json.loads(l)['text'];expected=prior[i];assert expected<=set([None,H(t)]),(i,'raw SHA mismatch')
 scan_both(t,'historical-legacy-index');found+=1
assert found==len(prior)
# T159 vs current T157 raw candidates checked at freeze; recheck exact candidate source both directions
for r in maps['T157'].values():c['T159'].scan(r['text'],'current-T157')
for r in maps['T159'].values():c['T157'].scan(r['text'],'registered-T159')
out={}
for k,q in c.items():
 e=q.excluded();out[k]={'rawRows':len(q.ids),'excluded':dict(collections.Counter(e.values())),'kept':len(q.ids)-len(e),'referenceCounts':dict(q.refs)}
 (P/(k+'-excluded-private.json')).write_text(json.dumps(e))
# Narrow training gate by IDs, not reselecting or relabeling any row.
(T157/'additional-exclusion-private.json').write_text(json.dumps(c['T157'].excluded()))
orig=[json.loads(l)for l in (T159/'held-private.jsonl').open()];assert len(orig)==len(maps['T159']);drop=c['T159'].excluded();final=[r for r in orig if r['id']not in drop]
p=T159/'held-final-private.jsonl';p.write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in final))
out['T159']['finalHeldSHA256']=hashlib.sha256(p.read_bytes()).hexdigest()
out['sourceSHA256']=hashlib.sha256(source.read_bytes()).hexdigest();out['scope']='Pre-model raw-only additional exclusion. Previously reserved original T159 rows remain evaluation-only forever; final scoring subset only narrows. No labels or predictions used for exclusions.'
(P/'aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
