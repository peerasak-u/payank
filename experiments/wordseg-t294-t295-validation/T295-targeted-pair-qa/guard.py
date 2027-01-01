import json,pathlib,unicodedata,hashlib,collections
from collections import defaultdict
P=pathlib.Path('.');R=pathlib.Path('../rebuild');B=pathlib.Path('../official-eval-only');names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm'];checks=json.loads((B/'checksums.json').read_text())
def norm(s):return ''.join(c for c in unicodedata.normalize('NFC',s).casefold() if c.isalnum() or unicodedata.category(c).startswith('M'))
def grams(s):return {s[i:i+5] for i in range(max(0,len(s)-4))}
def load(p):return [json.loads(l) for l in pathlib.Path(p).read_text().strip('\n').split('\n') if l.strip()]
refs=[];sources=[]
for file,src in [('../rebuild/v13-private.jsonl','v13'),('../T275-author-tech/author.private.jsonl','old-author'),('../T275-author-daily/author.private.jsonl','old-author'),('../T288-author-daily/author.private.jsonl','old-author'),('../T288-author-technical/author.private.jsonl','old-author')]:
 rr=[norm(r['text']) for r in load(file)];refs+=rr;sources+=[src]*len(rr)
# T294 natural evaluation is held-only, do not use it to generate/select new candidate content; it was not accessible to author. 
# Raw-only guard is acceptable as leakage avoidance, never use labels or focus terms from test.
for file in sorted(pathlib.Path('../T294-natural-supplement').glob('raw-*.jsonl')):
 rr=[norm(r['text']) for r in load(file)];refs+=rr;sources+=['T294-held-raw']*len(rr)
own=len(refs);official_counts={}
for n in names:
 p=B/'data'/f'{n}.jsonl';bb=p.read_bytes();assert hashlib.sha256(bb).hexdigest()==checks[p.name];r=[norm(json.loads(l)['text']) for l in bb.decode().strip('\n').split('\n')];official_counts[n]=len(r);refs+=r;sources+=[n]*len(r)
assert sum(official_counts.values())==40073
lookup=defaultdict(list);rg=[]
for j,s in enumerate(refs):
 g=grams(s);rg.append(g)
 for x in g:lookup[x].append(j)
def overlap(s,g,t,h):
 rat=min(len(s),len(t))/max(len(s),len(t)) if t and s else 0;inter=len(g&h);un=len(g|h);mn=min(len(g),len(h))
 return s==t or (rat>=.6 and (s in t or t in s)) or (un and inter/un>=.8) or (rat>=.6 and mn and inter/mn>=.95)
rows=load('../T295-paired-author/author.private.jsonl');pairs=defaultdict(list)
for r in rows:pairs[r['pairID']].append(r)
out=[];rej=collections.Counter()
for k,rr in pairs.items():
 assert len(rr)==2 and {r['expectedCut'] for r in rr}=={0,1} and len({r['matchKey'] for r in rr})==1
 reason=None
 for r in rr:
  t=norm(r['text']);g=grams(t);j=next((j for j in set(j for x in g for j in lookup[x]) if overlap(t,g,refs[j],rg[j])),None)
  if j is not None:reason='raw-overlap-'+sources[j];break
 if reason:rej[reason]+=1
 else:out+=rr
out.sort(key=lambda r:hashlib.sha256(('T295-random:'+r['id']).encode()).hexdigest())
raw=[];mp=[]
for r in out:
 blind=hashlib.sha256(('T295-blind:'+r['id']).encode()).hexdigest()[:24];raw.append({'id':blind,'text':r['text'],'targetUTF16':r['targetUTF16']});mp.append(dict(r,blindID=blind))
assert len(raw)==len({r['id'] for r in raw})
for k in range(2):
 (P/f'raw-batch{k}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in raw[k::2]))
(P/'map-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in mp))
agg={'pairsSubmitted':len(pairs),'pairsRetained':len(raw)//2,'rowsRetained':len(raw),'excluded':dict(rej),'refRows':own,'officialRawCounts':official_counts,'batchCounts':[len(raw[k::2]) for k in range(2)]}
(P/'overlap-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n');print(agg)
