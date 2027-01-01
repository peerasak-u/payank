import json,pathlib,unicodedata,collections,hashlib,re
from collections import defaultdict
P=pathlib.Path('.');R=pathlib.Path('../rebuild');B=pathlib.Path('../official-eval-only');names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm'];checks=json.loads((B/'checksums.json').read_text())
def norm(s):return ''.join(c for c in unicodedata.normalize('NFC',s).casefold() if c.isalnum() or unicodedata.category(c).startswith('M'))
def grams(s):return {s[i:i+5] for i in range(max(0,len(s)-4))}
def load(p):return [json.loads(l) for l in pathlib.Path(p).read_text().splitlines() if l.strip()]
refs=[norm(r['text']) for r in load(R/'v13-private.jsonl')];sources=['v13']*len(refs);old=[]
for p in ['../T275-author-tech/author.private.jsonl','../T275-author-daily/author.private.jsonl']:
 old.extend(norm(r['text']) for r in load(p))
refs+=old;sources+=['old-authored']*len(old);train_refs=refs[:];official_counts={}
for n in names:
 p=B/'data'/f'{n}.jsonl';bb=p.read_bytes();assert hashlib.sha256(bb).hexdigest()==checks[p.name];r=[norm(json.loads(l)['text']) for l in bb.decode().strip('\n').split('\n')];official_counts[n]=len(r);refs+=r;sources+=[n]*len(r)
assert sum(official_counts.values())==40073
authors=[]
for p,src in [('../T288-author-daily/candidate.private.jsonl','daily'),('../T288-author-technical/author.private.jsonl','technical')]:
 for r in load(p):
  assert ''.join(r['tokens'])==r['text']==''.join(r['longTokens'])
  if r.get('quarantine'):continue
  authors.append(dict(r,author=src))
# Stable order independent of any score; focus first then contrast.
authors.sort(key=lambda r:(not bool(r.get('focus')),hashlib.sha256(('T293:'+r['id']).encode()).hexdigest()))
lookup=defaultdict(list);rg=[]
for j,s in enumerate(refs):
 g=grams(s);rg.append(g)
 for x in g:lookup[x].append(j)
def overlap(s,g,t,h):
 rat=min(len(s),len(t))/max(len(s),len(t)) if t and s else 0;inter=len(g&h);un=len(g|h);mn=min(len(g),len(h))
 return s==t or (rat>=.6 and (s in t or t in s)) or (un and inter/un>=.8) or (rat>=.6 and mn and inter/mn>=.95)
def cuts(tokens):
 o=0;out=[]
 for t in tokens:o+=len(t);out.append(o)
 return out
def keys_focus(r):
 t=r['text'];focus=r['focus'];a=t.find(focus);b=a+len(focus)
 assert t.count(focus)==1 and focus in r['tokens'] and len(focus)>=7
 return {t[i-2:i+2] for i in range(a+2,b-1)}
def keys_cut(r):
 t=r['text'];return {t[i-2:i+2] for i in cuts(r['tokens'])[:-1] if i>=2 and i+2<=len(t) and re.fullmatch(r'[ก-๎]{4}',t[i-2:i+2])}
seen=[];focusset=set();focuskeys=set();out=[];rej=collections.Counter();kinds=collections.Counter()
for r in authors:
 if not r['text'] or not r['tokens']:raise ValueError('empty')
 t=norm(r['text']);g=grams(t);f=norm(r.get('focus') or '')
 if f and (f in focusset or any(f in s for s in train_refs)):rej['focus-seen-v13-old-cohort']+=1;continue
 if f:
  if r['focus'] not in r['tokens'] or r['text'].count(r['focus'])!=1 or len(r['focus'])<7 or not re.fullmatch(r'[ก-๎]+',r['focus']):rej['focus-invalid']+=1;continue
  ks=keys_focus(r)
 else:
  ks=keys_cut(r)&focuskeys
  if not ks:rej['no-matched-retained-focus-key']+=1;continue
 js=set(j for x in g for j in lookup[x]);rj=next((j for j in js if overlap(t,g,refs[j],rg[j])),None)
 if rj is not None:rej['raw-overlap-'+sources[rj]]+=1;continue
 if any(overlap(t,g,s,h) for s,h in seen):rej['cohort-near']+=1;continue
 seen.append((t,g))
 if f:focusset.add(f);focuskeys.update(ks)
 out.append(dict(r,matchKeys=sorted(ks)));kinds[(r['author'],'focus' if f else 'contrast')]+=1
# Pseudorandom anonymous IDs; batches balanced by hash, no category leakage.
out.sort(key=lambda r:hashlib.sha256(('T293-blind:'+r['id']).encode()).hexdigest())
raw=[];amap=[]
for i,r in enumerate(out):
 blind=hashlib.sha256(('T293:'+r['id']).encode()).hexdigest()[:24];raw.append({'id':blind,'text':r['text']});amap.append(dict(r,blindID=blind))
assert len({r['id'] for r in raw})==len(raw)
for k in range(3):
 a=raw[k::3];(P/f'raw-batch{k}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in a))
(P/'author-map-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in amap))
agg={'submitted':len(authors),'eligible':len(raw),'focus':len(focusset),'contrasts':len(raw)-len(focusset),'byAuthor':{str(k):v for k,v in kinds.items()},'excluded':dict(rej),'batches':[len(raw[k::3]) for k in range(3)],'refCounts':{'trainAndOldAuthored':len(train_refs),'officialRaw':official_counts}}
(P/'overlap-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n');print(agg)
