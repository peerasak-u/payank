"""Train-only annotation consistency audit. Emits aggregate statistics, never rows or context keys."""
import pathlib, json, hashlib, collections, re, math, unicodedata
from collections import Counter,defaultdict
D=pathlib.Path('../quality-t23-refine/train.jsonl')
expected='38e14d3ec25dd44a57d5eff349536979425752e33c1de85dedb75b1bcbe7b9d2'
assert hashlib.sha256(D.read_bytes()).hexdigest()==expected
R=[json.loads(l) for l in D.open()]
Thai=re.compile(r'[ก-ฮะ-ฺเ-๎]+')
mark=set('ัิีึืฺุู็่้๊๋์ํ๎')
lead=set('เแโใไ')
def legal(t,p):return p>0 and p<len(t) and t[p] not in mark and t[p-1] not in lead
def trusted(r): return r.get('qualityReviewed',False) or 'reviewed' in r['source'] or r['source'].startswith('authored-') or r['source']=='dual-original'
def cuts16(r):
 c=0;k=set()
 for w in r['tokens']:c+=len(w.encode('utf-16-le'))//2;k.add(c)
 return k
def each(r):
 c=cuts16(r);g=set(r.get('verifiedCuts',[]))
 for m in Thai.finditer(r['text']):
  t=m.group()
  o=len(r['text'][:m.start()].encode('utf-16-le'))//2
  for i in range(1,len(t)):
   if legal(t,i): yield t,i,o+i,int(o+i in c),o+i in g
def key(t,i,n):return ('#'*(max(0,n-i))+t[max(0,i-n):i],t[i:i+n]+'#'*(max(0,i+n-len(t))))
Ns=[3,4,5,6]
maps={n:defaultdict(lambda:[0,0]) for n in Ns}
s=defaultdict(Counter)
for r in R:
 if r['tokens'] and ''.join(r['tokens'])==r['text'] and trusted(r):
  for t,i,p,y,v in each(r):
   for n in Ns:
    maps[n][key(t,i,n)][y]+=1
total=Counter()
morph=defaultdict(Counter)
for r in R:
 W=cuts16(r)
 for m in r.get('morphRanges',[]):
  starts=m['start'];end=m['end'];b=set(m['boundaries'])
  assert starts in b and end in b
  o=morph[r['source']]
  o['ranges']+=1;o['morphInternal']+=len({x for x in b if starts<x<end});o['wordInternal']+=len({x for x in W if starts<x<end})
  o['morphOnly']+=len({x for x in b-W if starts<x<end});o['wordOnly']+=len({x for x in W-b if starts<x<end})
 if r['tokens'] and ''.join(r['tokens'])==r['text'] and not trusted(r):
  for t,i,p,y,v in each(r):
   if v: continue
   for n in Ns:
    o=s[r['source']+f'_n{n}'];o['positions']+=1
    a=maps[n].get(key(t,i,n))
    if a is None: continue
    o['sharedContexts']+=1
    if sum(a)>=2:
      o['support2']+=1
      if min(a)==0:
       o['deterministicSupport2']+=1
       if max(a)>=3:o['deterministicSupport3']+=1
       if a[1-y]>0:
        o['contradict2']+=1;o['weakSplitCanonJoin']+=y;o['weakJoinCanonSplit']+=1-y
        if max(a)>=3:o['contradict3']+=1
    elif a[1-y]>0:o['singleConflict']+=1
a={'trainSha256':expected,'rows':len(R),'distinctTexts':len({r['text'] for r in R}),'trustedRows':sum(map(trusted,R)), 'contextMaps':{n:{'keys':len(c),'intraTrustedDisagreeContexts':sum(bool(a and b) for a,b in c.values()),'unanimousSupport2':sum(min(a,b)==0 and a+b>=2 for a,b in c.values())} for n,c in maps.items()},'weakVsCanonical':s,'pairedMorphVsWord':morph}
pathlib.Path('criterion-audit-aggregate.json').write_text(json.dumps(a,indent=2))
print(json.dumps(a,indent=2))
