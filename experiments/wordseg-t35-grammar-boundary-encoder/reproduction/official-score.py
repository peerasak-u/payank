import os,pathlib,sys,json,hashlib,collections,re,unicodedata,subprocess,time,statistics,concurrent.futures
P=pathlib.Path(__file__).parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',os.getcwd()));B=R/'verification/benchmark';sys.path.insert(0,str(B))
from thaiws import word_counts,boundary_counts,f1,load_set
names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm']
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
checks=json.load(open(B/'checksums.json'));alltest=set();idx=collections.defaultdict(set)
n=0
for k in names:
 q=B/'data'/f'{k}.jsonl';assert sha(q)==checks[q.name]
 for r in load_set(k):
  s=norm(r['text']);alltest.add(s);n+=1
  if len(s)>=32:idx[s[:12]].add(s)
assert n==40073
a={}
for k,p in {'hard_pool':R/'quality-t23-refine/train.jsonl','independent':R/'t18-repair-data/dev.jsonl'}.items():
 c=collections.Counter()
 for line in p.open():
  s=norm(json.loads(line)['text']);c['rows']+=1;c['exact']+=s in alltest;c['containedMin32']+=any(s.startswith(x,j) for j in range(max(0,len(s)-31)) for x in idx.get(s[j:j+12],()))
 a[k]=dict(c);assert not c['exact'] and not c['containedMin32']
a['pinnedRows']=n
(P/'audit-aggregate.json').write_text(json.dumps(a,indent=2));print('audit',a,flush=True)
arms=['grammar','geometry','base','T25']
def one(task):
 arm,k=task;t=time.monotonic();raw=subprocess.check_output(['node',str(P/'official-predict.mjs'),arm,k]);pred=[json.loads(l) for l in raw.splitlines()];rows=load_set(k);assert len(pred)==len(rows)
 wc=word_counts(rows,pred).sum(0);bc=boundary_counts(rows,pred).sum(0)
 d={'lines':len(rows),'wordF1':float(f1(wc)),'boundaryF1':float(f1(bc)),'wordCounts':wc.tolist(),'boundaryCounts':bc.tolist(),'predictionSha256':hashlib.sha256(raw).hexdigest()}
 print(arm,k,d['wordF1'],d['boundaryF1'],round(time.monotonic()-t,1),flush=True);return arm,k,d
res={x:{} for x in arms}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
 futures=[ex.submit(one,(arm,k)) for k in names for arm in arms]
 for f in concurrent.futures.as_completed(futures):
  arm,k,d=f.result();res[arm][k]=d
  (P/'partial.json').write_text(json.dumps(res,indent=2))
agg={}
for arm,r in res.items():
 assert sum(x['lines'] for x in r.values())==40073
 agg[arm]={'wordF1':statistics.mean([x['wordF1'] for x in r.values()]),'boundaryF1':statistics.mean([x['boundaryF1'] for x in r.values()]),'perSet':r}
assert abs(agg['T25']['wordF1']-80.6304283654789)<1e-10
(P/'official-aggregate.json').write_text(json.dumps({'scope':'Post-freeze diagnostic only; no benchmark tuning or selection. Seven pinned test sets, macro average of per-set corpus F1; standalone JS.','audit':a,'results':agg},indent=2));print({a:{k:v for k,v in x.items() if k!='perSet'} for a,x in agg.items()},flush=True)
