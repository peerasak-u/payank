"""Train-only non-Wiki raw selection; no old label fields or benchmark labels accessed."""
import pathlib,json,collections,hashlib,re,os
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))
prior=set()
for d in ['payank-t58-label-repair','payank-t59-scaled-repair','payank-t72-broad-reannotation','payank-t77-wiki-focus']:
 prior.update(v['rowIndex']for v in json.loads((W/d/'raw-map-private.json').read_text()).values())
norm=lambda x:re.sub(r'\s+','',x);h=lambda x:hashlib.sha256(x.encode()).hexdigest()
seen={norm(r['text'])for r in map(json.loads,(W/'payank-t81-strict-wiki-growth/clean-train-private.jsonl').read_text().splitlines())}
seen|={norm(r['text'])for r in map(json.loads,(W/'payank-t84-context-diversity/dataset-final-private.jsonl').read_text().splitlines())}
quotas={'tatoeba':600,'talpco-weakword':300,'authored-multiregister-v8':300};buckets=collections.defaultdict(list);texts={}
for i,line in enumerate((R/'quality-t23-refine/train.jsonl').open()):
 r=json.loads(line);t=r['text'];s=norm(t);src=r['source']
 if i in prior or src not in quotas or r.get('qualityReviewed')or not 12<=len(t)<=160 or '|'in t or s in seen:continue
 seen.add(s);texts[i]=t;band=0 if len(t)<=40 else 1 if len(t)<=75 else 2
 buckets[src,band].append(i)
chosen=[];grams=[];selected=set()
for src,n in quotas.items():
 # Avoid over-concentrating in the overwhelming short Tatoeba/TALPCo bands. Take eligible longer rows first as quotas permit.
 targets={'tatoeba':[500,95,5],'talpco-weakword':[275,25,0],'authored-multiregister-v8':[8,230,62]}[src]
 for band,k in enumerate(targets):
  count=0
  pool=sorted(buckets[src,band],key=lambda i:h('T88:'+texts[i]))
  for i in pool:
   if count>=k:break
   t=norm(texts[i]);g={t[j:j+5]for j in range(len(t)-4)}
   if any(len(g&v)/max(1,len(g|v))>.78 for v in grams):continue
   grams.append(g);chosen.append((i,src,band));selected.add(i);count+=1
 # Backfill with novel rows from same source only.
 need=n-sum(s==src for _,s,_ in chosen)
 for b in range(3):
  for i in sorted(buckets[src,b],key=lambda i:h('T88-backfill:'+texts[i])):
   if need<=0:break
   if i in selected:continue
   t=norm(texts[i]);g={t[j:j+5]for j in range(len(t)-4)}
   if any(len(g&v)/max(1,len(g|v))>.78 for v in grams):continue
   grams.append(g);chosen.append((i,src,b));selected.add(i);need-=1
chosen.sort(key=lambda r:h('T88-order:'+texts[r[0]]));mapping={};raw=[]
for j,(i,s,b) in enumerate(chosen):
 k=f'N{j+1:04}';t=texts[i];mapping[k]={'rowIndex':i,'source':s,'arm':s,'lengthBand':b,'textSha256':h(t)};raw.append({'reviewId':k,'text':t})
for i in range(6):(P/f'raw-batch-{i+1}.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n'for x in raw[i::6]))
(P/'raw-map-private.json').write_text(json.dumps(mapping));o={'scope':'Stratified non-Wiki raw train only, own annotations to follow. Old labels not accessed; no benchmark labels. Exact normalized and new within-wave 5gram near-duplicates excluded.','rows':len(raw),'source':dict(collections.Counter(v['source']for v in mapping.values())),'lengthBand':dict(collections.Counter(v['lengthBand']for v in mapping.values())),'chars':sum(len(x['text'])for x in raw),'mixedLatin':sum(bool(re.search('[A-Za-z]',x['text']))for x in raw),'decimal':sum(bool(re.search(r'\d',x['text']))for x in raw)}
(P/'selection-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
