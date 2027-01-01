import json,pathlib,unicodedata,hashlib,sys,collections
from collections import defaultdict
P=pathlib.Path('.');R=pathlib.Path('../rebuild');B=pathlib.Path('../official-eval-only');names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm'];checks=json.loads((B/'checksums.json').read_text())
def norm(s):return ''.join(c for c in unicodedata.normalize('NFC',s).casefold() if c.isalnum() or unicodedata.category(c).startswith('M'))
def grams(s):return {s[i:i+5] for i in range(max(0,len(s)-4))}
def load(p):return [json.loads(l) for l in pathlib.Path(p).read_text().strip('\n').split('\n') if l.strip()]
refs=[];sources=[]
for file,src in [('../rebuild/v13-private.jsonl','v13'),('../T275-author-tech/author.private.jsonl','old-author'),('../T275-author-daily/author.private.jsonl','old-author'),('../T288-author-daily/author.private.jsonl','old-author'),('../T288-author-technical/author.private.jsonl','old-author')]:
 rr=[norm(r['text']) for r in load(file)];refs+=rr;sources+=[src]*len(rr)
rr=[norm(r['text']) for r in load('../T295-targeted-pair-qa/accepted-private.jsonl')];refs+=rr;sources+=['T295-new-train']*len(rr)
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
name=sys.argv[1];input=sys.argv[2];assert name in ('legal','scholarly','labor','tourism','tech')
if (P/f'raw-{name}.jsonl').exists():raise ValueError('frozen pack exists')
rr=load(input);seen=[];families=set();reasons=collections.Counter();raw=[];meta=[]
for prior in sorted(P.glob('raw-*.jsonl')):
 for r in load(prior):
  t=norm(r['text']);seen.append((t,grams(t)))
for r in rr:
 assert r.get('text') and r.get('id') and r.get('url') and (r.get('family') or r.get('doc_family') or r.get('document_family') or r.get('document_id')),set(r)
 fam=str(r.get('family') or r.get('doc_family') or r.get('document_family') or r.get('document_id'));t=norm(r['text']);g=grams(t)
 if fam in families:reasons['duplicate-family']+=1;continue
 j=next((j for j in set(j for x in g for j in lookup[x]) if overlap(t,g,refs[j],rg[j])),None)
 if j is not None:reasons['raw-overlap-'+sources[j]]+=1;continue
 if any(overlap(t,g,s,h) for s,h in seen):reasons['cohort-overlap']+=1;continue
 blind=hashlib.sha256(('T294:'+name+':'+r['id']).encode()).hexdigest()[:24];raw.append({'id':blind,'text':r['text']});meta.append(dict(r,blindID=blind));seen.append((t,g));families.add(fam)
assert len(raw)==len(families)==len({r['id'] for r in raw})
(P/f'raw-{name}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in raw));(P/f'meta-{name}-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in meta))
agg={'register':name,'submitted':len(rr),'retained':len(raw),'excluded':dict(reasons),'ownRawRefs':own,'officialRawRefs':official_counts}
(P/f'overlap-{name}-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n');print(agg)
