import json,hashlib,pathlib,collections,re
P=pathlib.Path.cwd();norm=lambda s:re.sub(r'\s+','',s);digest=lambda s:hashlib.sha256(s.encode()).hexdigest()
# Raw-only prior train text, not labels. Also prevent repeats of any earlier contextual family even if it was held.
prior=[]
for r in map(json.loads,(P.parent/'payank-t121-active-growth/clean-train-private.jsonl').read_text().splitlines()):prior.append(norm(r['text']))
for source in ['payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context','payank-t143-natural-reserve']:
 for r in json.loads((P.parent/source/'raw-map-private.json').read_text()).values():prior.append(norm(r['text']))
for i in range(1,7):
 for r in map(json.loads,(P.parent/'payank-t98-diverse-raw'/f'raw-batch-{i}.jsonl').read_text().splitlines()):prior.append(norm(r['text']))
seen=set(prior);grams=lambda t:{t[i:i+5]for i in range(max(0,len(t)-4))}
# Inverted rare-gram lookup gives exact Jaccard candidates without scanning every prior text.
index=collections.defaultdict(list);seq=[]
for t in sorted(set(prior)):
 g=grams(t)
 if len(g)<5:continue
 i=len(seq);seq.append((g,'prior'))
 for k in g:index[k].append(i)
def near(t,f):
 g=grams(t)
 if len(g)<5:return False
 hits=collections.Counter(i for k in g for i in index.get(k,()))
 for i,n in hits.items():
  q,other=seq[i]
  if other==f:continue
  if n/(len(g)+len(q)-n)>=.82:return True
 return False
def add(t,f):
 g=grams(t)
 if len(g)<5:return
 i=len(seq);seq.append((g,f))
 for k in g:index[k].append(i)
rows=[];drop=[]
for source in ['everyday','news','mixed']:
 a=list(map(json.loads,(P/f'{source}-raw.jsonl').read_text().splitlines()));assert len(a)==120
 assert all(set(r)=={'id','family','category','text'} and all(isinstance(r[k],str) and r[k] for k in r) for r in a),source
 assert len({r['id'] for r in a})==len(a),source
 families=collections.defaultdict(list)
 for r in a:
  t=norm(r['text']);f=source+':'+str(r['family'])
  if t in seen or near(t,f):drop.append({'source':source,'id':r['id'],'reason':'exact/near raw duplicate'});continue
  seen.add(t);add(t,f);families[r['family']].append(r)
 keys=sorted(families,key=lambda f:digest('T144-frozen-family:'+source+':'+str(f)))
 a=0;b=round(len(keys)*.50)
 for i,f in enumerate(keys):
  part='fit'if i<b else'held'
  for r in families[f]:
   rows.append({'text':r['text'],'category':r['category'],'id':source+':'+str(r['id']),'family':source+':'+str(f),'source':source,'domain':r['category'],'partition':part,'textSha256':digest(r['text'])})
rows.sort(key=lambda r:digest('T144-blind:'+r['textSha256']));mapping={};groups=[[]for _ in range(6)]
for i,r in enumerate(rows):
 k=f'E{i+1:04}';mapping[k]=r;groups[i%6].append({'reviewId':k,'text':r['text']})
for i,rs in enumerate(groups,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in rs))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False));(P/'dedupe-quarantine-private.json').write_text(json.dumps(drop));o={'scope':'Three independent original fresh-validation-only raw generators; freeze family split before annotation. Exact normalized and Jaccard 5gram >=.82 across prior corpora and different new families removed; within-family meaningful contrast permitted. No official examples used to construct data.','rows':len(rows),'families':len(set(r['family']for r in rows)),'partitions':dict(collections.Counter(r['partition']for r in rows)),'long80plus':dict(collections.Counter(r['partition']for r in rows if len(r['text'])>=80)),'by_source':dict(collections.Counter(r['source']for r in rows)),'groups':[len(g)for g in groups],'dropped':len(drop),'rawMapSha256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest()};(P/'split-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
