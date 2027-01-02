import pathlib, collections, json, hashlib, unicodedata, re, xml.etree.ElementTree as ET
from collections import defaultdict, Counter
P=pathlib.Path('.')
R=pathlib.Path('..')
SRC=P/'source'
apps={'Settings':('android-settings-th.xml','7c598253ff60f06f8e6fe046f18fd88e9daa72d3')}
for name in ('Contacts','Calendar','DocumentsUI','Messaging','DeskClock','Camera2'):
 rev=json.loads((SRC/(name+'.commit.json')).read_text().split('\n',1)[1])['commit']
 apps[name]=(name+'.xml',rev)
def norm(s):
 return ''.join(c for c in unicodedata.normalize('NFC',s).casefold() if c.isalnum() or unicodedata.category(c).startswith('M'))
def grams(s):return {s[i:i+5] for i in range(max(0,len(s)-4))}
def digest(s):return hashlib.sha256(s.encode()).hexdigest()
def load(p):return [json.loads(l) for l in p.read_text().splitlines() if l.strip()]
def overlap(s,g,t,h):
 if not t or not s:return False
 ratio=min(len(s),len(t))/max(len(s),len(t));i=len(g&h);u=len(g|h);n=min(len(g),len(h))
 return s==t or (ratio>=.6 and (s in t or t in s)) or (u and i/u>=.8) or (ratio>=.6 and n and i/n>=.95)
def thi(s):return sum('\u0e01'<=c<='\u0e5b' for c in s)
def mixed(s):return bool(re.search(r'[A-Za-z0-9\u0e50-\u0e59]',s))
def bin_for(t):
 n=len(norm(t));return ('mixed' if mixed(t) else 'thai')+'-'+('short' if n<35 else 'mid' if n<65 else 'long')
REF_FILES=[R/'rebuild/v13-private.jsonl',R/'T275-author-tech/author.private.jsonl',R/'T275-author-daily/author.private.jsonl',R/'T288-author-daily/candidate.private.jsonl',R/'T288-author-technical/author.private.jsonl',R/'T293-context-data/author-map-private.jsonl',R/'T295-targeted-pair-qa/map-private.jsonl']
# v16 identical raw to v13, labels irrelevant. Never touch official-eval-only, retired supplements, or labels.
refs=[]
ref_count={}
for p in REF_FILES:
 rows=[norm(r['text']) for r in load(p) if isinstance(r.get('text'),str)]
 refs.extend(rows);ref_count[str(p)]=len(rows)
refs=list(dict.fromkeys(refs));rgrams=[grams(x) for x in refs];ind=defaultdict(set)
for i,g in enumerate(rgrams):
 for x in g:ind[x].add(i)
def is_near_ref(t,g):
 ids=set(i for x in g for i in ind.get(x,()))
 return any(overlap(t,g,refs[i],rgrams[i]) for i in ids)
sources=[];stats={};cand=[]
for app,(file,rev) in apps.items():
 p=SRC/file;blob=p.read_bytes();assert b'The Android Open Source Project' in blob[:1000] and b'Apache License, Version 2.0' in blob[:1000]
 sources.append({'app':app,'revision':rev,'url':f'https://android.googlesource.com/platform/packages/apps/{app}/+/{rev}/res/values-th/strings.xml','file':file,'sha256':hashlib.sha256(blob).hexdigest(),'fileLicense':'Apache-2.0','copyrightNotice':re.search(rb'Copyright[^\n]*',blob[:1000]).group(0).decode().strip()})
 entries=ET.fromstring(blob);c=Counter(xmlEntries=len(entries))
 for el in entries:
  if el.tag!='string' or not isinstance(el.text,str) or len(el):c['notStandaloneString']+=1;continue
  t=el.text.strip()
  if len(t)>=2 and t[0]==t[-1]=='"':t=t[1:-1]
  # No transformations of visible content beyond outer Android resource delimiters.
  if any(x in t for x in ['\\','%','<','>','{','}','\n','\r','\t','@string/']):c['markupEscapePlaceholder']+=1;continue
  if re.search(r'[\x00-\x1f\u200b-\u200f\u202a-\u202e\ufeff]',t):c['control']+=1;continue
  n=norm(t)
  if not (18<=len(n)<=125 and thi(n)>=.6*len(n)):c['lengthOrThai']+=1;continue
  if not el.get('name'):c['missingKey']+=1;continue
  g=grams(n)
  if is_near_ref(n,g):c['nearExistingTrain']+=1;continue
  key=el.get('name')
  # Limit repeated resource key families, with app-specific strata, across very different topics.
  family='_'.join(key.split('_')[:2])
  cand.append({'id':digest(f'T305:{app}:{rev}:{key}:'+json.dumps(el.attrib,sort_keys=True)+':'+t)[:24],'sourceApp':app,'resourceKey':key,'resourceAttributes':dict(el.attrib),'family':family,'text':t,'stratum':bin_for(t),'origin':'AOSP-localization','norm':n,'grams':g})
  c['rawEligible']+=1
 stats[app]=dict(c)
# Balance apps and strata before capping; deterministic rank independent of any model.
# Select max 6 per stratum, 36 per app, max 2 strings from same family.
by_app=defaultdict(list)
for row in cand:by_app[row['sourceApp']].append(row)
seen=[];select=[];stats2={}
for app,rows in by_app.items():
 rows.sort(key=lambda z:digest(z['id']+'T305-v1'))
 by_strat=Counter();families=Counter();c=Counter()
 for row in rows:
  if by_strat[row['stratum']]>=6 or sum(by_strat.values())>=36:c['capStratum']+=1;continue
  if families[row['family']]>=2:c['capFamily']+=1;continue
  if any(overlap(row['norm'],row['grams'],a,b) for a,b in seen):c['nearCohort']+=1;continue
  by_strat[row['stratum']]+=1;families[row['family']]+=1
  seen.append((row['norm'],row['grams']))
  select.append({k:v for k,v in row.items() if k not in ('norm','grams')})
 c['selected']=sum(by_strat.values());stats2[app]={'counts':dict(c),'strata':dict(by_strat)}
assert len({r['id'] for r in select})==len(select)
def write(path,rows):
 path.write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rows))
write(P/'raw-private.jsonl',select)
# Blind review 3 per app stratum where possible, limited overall; preserve complete raw pool privately for later label work.
sample=[r for app in apps for strat in ('mixed-short','mixed-mid','mixed-long','thai-short','thai-mid','thai-long') for r in sorted([r for r in select if r['sourceApp']==app and r['stratum']==strat],key=lambda r:digest('review:'+r['id']))[:2]]
sample.sort(key=lambda r:digest('blind:'+r['id']))
write(P/'review-raw-private.jsonl',[{'id':r['id'],'text':r['text']} for r in sample])
write(P/'review-provenance-private.jsonl',sample)
(P/'source-manifest.json').write_text(json.dumps(sources,indent=2,ensure_ascii=False)+'\n')
agg={'refs':ref_count,'uniqueTrainReferenceTexts':len(refs),'extract':stats,'select':stats2,'selected':len(select),'reviewSample':len(sample),'selectedStrata':dict(Counter(r['stratum'] for r in select)),'reviewStrata':dict(Counter(r['stratum'] for r in sample)),'mixedRows':sum(mixed(r['text']) for r in select),'sourceApps':len(apps),'officialBenchmarkAccess':False}
(P/'qc-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n')
print(json.dumps(agg,indent=2))
