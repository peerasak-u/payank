import json,hashlib,pathlib,collections,re
P=pathlib.Path.cwd();norm=lambda s:re.sub(r'\s+','',s);digest=lambda s:hashlib.sha256(s.encode()).hexdigest()
prior={norm(json.loads(r)['text'])for r in (P.parent/'payank-t81-strict-wiki-growth/clean-train-private.jsonl').read_text().splitlines()}
rows=[];seen=set();drop=[]
for source in ['everyday','formal','compound']:
 a=list(map(json.loads,(P/f'{source}-raw.jsonl').read_text().splitlines()));assert len(a)==110
 families=collections.defaultdict(list)
 for r in a:
  t=norm(r['text'])
  if t in prior or t in seen:drop.append({'source':source,'id':r['id'],'reason':'exact-normalized'});continue
  seen.add(t);families[r['family']].append(r)
 keys=sorted(families,key=lambda f:digest('T84-frozen-family:'+source+':'+str(f)))
 # 60% training / 20% fit / 20% held, complete family groups assigned prior to annotations
 a=round(len(keys)*.60);b=round(len(keys)*.80)
 for i,f in enumerate(keys):
  part='train'if i<a else'fit'if i<b else'held'
  for r in families[f]:
   rows.append({**r,'id':source+':'+str(r['id']),'family':source+':'+str(f),'source':source,'domain':r['category'],'partition':part,'textSha256':digest(r['text'])})
rows.sort(key=lambda r:digest('T84-blind:'+r['textSha256']));mapping={};groups=[[]for _ in range(6)]
for i,r in enumerate(rows):
 k=f'X{i+1:04}';mapping[k]=r;groups[i%6].append({'reviewId':k,'text':r['text']})
for i,rs in enumerate(groups,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in rs))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False));(P/'dedupe-quarantine-private.json').write_text(json.dumps(drop));o={'scope':'Original raw generation by 3 independent contextual teams, no labels. Frozen family split before annotation, raw normalized exact overlap removed against clean-v6. No official benchmark data used to construct examples.','rows':len(rows),'families':len(set(r['family']for r in rows)),'partitions':dict(collections.Counter(r['partition']for r in rows)),'long80plus':dict(collections.Counter(r['partition']for r in rows if len(r['text'])>=80)),'by_source':dict(collections.Counter(r['source']for r in rows)),'groups':[len(g)for g in groups],'dropped':len(drop),'rawMapSha256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest()};(P/'split-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
