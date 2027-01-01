import collections,hashlib,json,pathlib,re,unicodedata,os
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())))
norm=lambda t:re.sub(r'\s+','',unicodedata.normalize('NFC',t))
def cut(s):
 a=s.split('|')
 if not all(a):raise ValueError('empty token')
 i=0;c=set()
 for t in a:
  if t.strip() and any(ch.isspace() for ch in t):raise ValueError('internal space')
  i+=len(t);c.add(i)
 return ''.join(a),c,a
# Existing rows as exclusion-only text read. Official labels never accessed.
sources=[R/'quality-t23-refine/train.jsonl',R/'t18-repair-data/dev.jsonl',P.parent/'payank-t54-own-teacher/legal-private.jsonl',P.parent/'payank-t55-mixed-teacher/legal-private.jsonl',P.parent/'payank-t57-numeric-structure/legal-private.jsonl',P.parent/'payank-t56-real-teacher/dataset-final-private.jsonl',P.parent/'payank-t63-clean-expansion/before-legal-private.jsonl',P.parent/'payank-t67-targeted-clean/legal-private.jsonl'];B=R/'verification/benchmark'
checks=json.loads((B/'checksums.json').read_text())
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 f=B/'data'/f'{n}.jsonl';assert hashlib.sha256(f.read_bytes()).hexdigest()==checks[f.name];sources.append(f)
exclude=set();idx=collections.defaultdict(set)
for file in sources:
 for l in file.open():
  s=norm(json.loads(l)['text']);exclude.add(s)
  if len(s)>=32:idx[s[:12]].add(s)
# Search forward/reverse exact containment of substantial (>=32 characters) full rows.
def overlap(s):
 if s in exclude:return 'existing_exact'
 if any(s.startswith(x,j)for j in range(max(0,len(s)-31)) for x in idx.get(s[j:j+12],())):return 'contains_existing'
 if len(s)>=32 and any(s in t for t in exclude if len(t)>=len(s)):return 'contained_in_existing'
 return None
names=os.environ.get('T71_LANES','compound,indic,names,punctuation,conversation,long').split(',')
allrows=[];quarantine=[];counts=collections.Counter();by=collections.defaultdict(collections.Counter)
for name in names:
 f=P/(name+'.jsonl')
 if not f.exists():continue
 for line in f.open():
  r=json.loads(line);counts['authored']+=1;by[name]['authored']+=1
  try:
   if r['confidence']!='high':raise ValueError('uncertain')
   if r['domain'] not in ['news','chat']:raise ValueError('invalid_domain')
   s,cs,a=cut(r['short']);l,cl,b=cut(r['long'])
   if s!=l:raise ValueError('criterion_text_mismatch')
   if not cl<=cs:raise ValueError('non_nested')
   if len(s)<(2 if name=='conversation' else 10):raise ValueError('too_short')
   # Every whitespace token must remain the same, and neither criterion may merge across whitespace.
   key=norm(s);why=overlap(key)
   if why:raise ValueError(why)
   allrows.append({**r,'source':name,'text':s,'tokens':a,'longTokens':b,'key':key})
  except (KeyError,ValueError) as e:
   qu={'source':name,'id':r.get('id'),'reason':str(e),'row':r};quarantine.append(qu);by[name][str(e)]+=1;counts[str(e)]+=1
groups=collections.defaultdict(list)
for r in allrows:groups[r['key']].append(r)
out=[]
for key,rows in groups.items():
 if len(rows)>1:
  variants={(r['short'],r['long']) for r in rows}
  if len(variants)>1:
   for r in rows:quarantine.append({'source':r['source'],'id':r['id'],'reason':'conflicting_duplicate','row':r});counts['conflicting_duplicate']+=1
   continue
  counts['duplicate_removed']+=len(rows)-1
 r=rows[0]
 # same normalized family globally across authors; salted deterministic allocation, avoid lexical family leakage.
 f=norm(str(r['family']))
 h=int(hashlib.sha256(('T71-family-v1:'+f).encode()).hexdigest()[:8],16)%100
 r['partition']='train' if h<70 else ('fit' if h<85 else 'held')
 r['textSha256']=hashlib.sha256(r['text'].encode()).hexdigest()
 del r['key'];out.append(r);by[r['source']][r['partition']]+=1
# Mechanical near duplicates across new dataset: exact matching 5-gram Jaccard > .82; quarantine later row if from different family.
gram=lambda t:{t[i:i+5] for i in range(len(t)-4)}
kept=[];grams=[]
for r in out:
 g=gram(norm(r['text']))
 q=next((a for a,h in zip(kept,grams) if norm(str(a['family']))!=norm(str(r['family'])) and len(g&h)/max(1,len(g|h))>.82),None)
 if q:quarantine.append({'source':r['source'],'id':r['id'],'reason':'near_duplicate','row':r});counts['near_duplicate']+=1
 else:kept.append(r);grams.append(g)
out=kept
(P/'audited-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in out))
(P/'quarantine-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in quarantine))
meta={'scope':'Teacher authored private rows; complete test text only used for exclusion, no official labels. Family-hash split frozen, no human-gold claim. Mechanical validation only, separate blind review and Thai legal-boundary audit still required.','counts':dict(counts),'accepted':len(out),'by_author':{k:dict(v)for k,v in by.items()},'by_partition':dict(collections.Counter(r['partition'] for r in out)),'by_domain':dict(collections.Counter(r['domain'] for r in out)),'multiCriterionRows':sum(r['short']!=r['long'] for r in out),'distinctFamilies':len({norm(str(r['family'])) for r in out}),'chars':sum(len(r['text']) for r in out),'quarantined':len(quarantine)}
(P/'audit-aggregate.json').write_text(json.dumps(meta,indent=2)+'\n');print(json.dumps(meta,indent=2))
