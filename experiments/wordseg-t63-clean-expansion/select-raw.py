"""Expand clean-room with new licensed source text, not old teacher labels. Formal Wiki clauses and natural short dialog."""
import pathlib,json,hashlib,re,collections,os
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));B=R/'verification/benchmark'
norm=lambda s:re.sub(r'\s+','',s)
# Raw-only exclusion. Previous synthetic train/fit/held and natural T56 source rows, old train and official texts.
exclude=set();idx=collections.defaultdict(set)
paths=[R/'quality-t23-refine/train.jsonl',R/'t18-repair-data/dev.jsonl',W/'payank-t54-own-teacher/legal-private.jsonl',W/'payank-t55-mixed-teacher/legal-private.jsonl',W/'payank-t57-numeric-structure/legal-private.jsonl']
paths += [W/'payank-t56-real-teacher'/f'raw-batch-{i}.jsonl'for i in range(1,4)]
checks=json.loads((B/'checksums.json').read_text())
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 f=B/'data'/f'{n}.jsonl';assert hashlib.sha256(f.read_bytes()).hexdigest()==checks[f.name];paths.append(f)
for f in paths:
 for l in f.open():
  s=norm(json.loads(l)['text']);exclude.add(s)
  if len(s)>=32:idx[s[:12]].add(s)
def overlap(s):
 if s in exclude:return True
 if any(s.startswith(x,j)for j in range(max(0,len(s)-31))for x in idx.get(s[j:j+12],())):return True
 if len(s)>=32 and any(s in x for x in exclude if len(x)>=len(s)):return True
 return False
source=W/'payank-t52-broad-teacher/pseudo-private.jsonl';groups=collections.defaultdict(list);seen=set()
def chunks(t):
 # Only existing whitespace-boundary units, no artificial word splitting. Keep each original group together.
 parts=re.split(r'(\s+)',t.strip());v=''
 for p in parts:
  if not p:continue
  if len(v)+len(p)>155 and len(v.strip())>=55:
   yield v.strip();v=p.lstrip() if p.isspace() else p
  else:v+=p
 if 55<=len(v.strip())<=170:yield v.strip()
def offer(r,text,family):
 s=norm(text)
 if not s or s in seen or '|' in text or len(s)<15 or not re.search('[ก-ฮ]',text):return
 seen.add(s);groups[r['source']].append({**r,'text':text,'family':family})
for l in source.open():
 r=json.loads(l);t=r['text'];fam=hashlib.sha256(t.encode()).hexdigest()
 if 'wiki' in r['source']:
  for q in chunks(t):offer(r,q,fam)
 elif 20<=len(t)<=130:offer(r,t,fam)
quota={'pseudo-tatoeba-fresh':200,'pseudo-massive-fresh':220,'pseudo-lotusdis-fresh':280,'pseudo-oasst2-fresh':20,'pseudo-wiki-repaired':480}
out=[];counts=collections.Counter()
for src,k in quota.items():
 a=sorted(groups[src],key=lambda x:hashlib.sha256(('T63-select:'+x['text']).encode()).hexdigest());families=set()
 for r in a:
  if counts[src]>=k:break
  if r['family'] in families:continue # one excerpt per original paragraph
  if overlap(norm(r['text'])):continue
  out.append(r);counts[src]+=1;families.add(r['family'])
out.sort(key=lambda r:hashlib.sha256(('T63-shuffle:'+r['text']).encode()).hexdigest());mapping={};data=[]
for i,r in enumerate(out):
 k=f'E{i+1:04}';h=int(hashlib.sha256(('T63-partition:'+r['family']).encode()).hexdigest()[:8],16)%100
 mapping[k]={'source':r['source'],'license':r['license'],'partition':'train' if h<72 else ('fit'if h<86 else'held'),'family':r['family'],'textSha256':hashlib.sha256(r['text'].encode()).hexdigest()};data.append({'reviewId':k,'text':r['text']})
for i in range(6):(P/f'raw-batch-{i+1}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in data[i::6]))
(P/'raw-map-private.json').write_text(json.dumps(mapping,indent=2));o={'scope':'New raw text from prior licensed pool only, excludes previous raw rows and pinned official text using exact+contained full row min32. Wikipedia excerpt units at natural whitespace boundaries, one per original paragraph. No external logits/labels.','rows':len(out),'by_source':dict(counts),'by_partition':dict(collections.Counter(r['partition']for r in mapping.values())),'chars':sum(len(r['text'])for r in out)}
(P/'selection-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
