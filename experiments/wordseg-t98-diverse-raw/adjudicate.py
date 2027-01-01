"""Third own-teacher quality gate, preserve per-task masks, never use old weak labels."""
import json,pathlib,collections
P=pathlib.Path.cwd();rows=list(map(json.loads,(P/'dataset-final-private.jsonl').read_text().splitlines()));a={r['reviewId']:r for i in range(1,7)for r in map(json.loads,(P/f'review-a{i}.jsonl').read_text().splitlines())};b={r['reviewId']:r for i in range(1,7)for r in map(json.loads,(P/f'review-b{i}.jsonl').read_text().splitlines())};mp=json.loads((P/'third-map-private.json').read_text());third={}
def parse(v):
 i=0;c=set()
 for t in v.split('|'):assert t;i+=len(t.encode('utf-16-le'))//2;c.add(i)
 return v.replace('|',''),c
def tok(s,c):
 z=s.encode('utf-16-le');last=0;o=[]
 for i in sorted(c|{len(z)//2}):
  if i<=last:continue
  o.append(z[last*2:i*2].decode('utf-16-le'));last=i
 assert ''.join(o)==s and all(o);return o
for f in P.glob('third-review-*.jsonl'):
 for r in map(json.loads,f.read_text().splitlines()):
  k=r['reviewId'];assert k in mp and k not in third;third[k]=r
assert set(mp)==set(third)
t={mp[k]:v for k,v in third.items()};out=[];st=collections.Counter()
for r in rows:
 k=r['id'];text,s=parse(a[k]['short']);_,l=parse(a[k]['long']);_,s2=parse(b[k]['short']);_,l2=parse(b[k]['long']);sm=set(r['shortMaskPositions']);lm=set(r['longMaskPositions']);old=set(s);q=t.get(k)
 if q:
  st['thirdRows']+=1;tt,c=parse(q['short']);tl,cl=parse(q['long']);assert tt==tl==text and cl<=c
  if q['confidence']=='high':
   st['thirdHigh']+=1;ns=set(s);nl=set(l)
   for p in sm:
    if p in c:ns.add(p)
    else:ns.discard(p)
   for p in lm:
    if p in cl:nl.add(p)
    else:nl.discard(p)
   if ns in (s,s2,c):s=ns;st['shortResolved']+=len(sm);st['shortChanged']+=len(old^s);sm=set()
   else:st['shortIncoherentSkipped']+=len(sm)
   if nl in (l,l2,cl)and nl<=s:l=nl;st['longResolved']+=len(lm);lm=set()
   else:st['longIncoherentSkipped']+=len(lm)
  else:st['thirdUncertain']+=1
 for p in l-s:l.discard(p);lm.add(p)
 out.append({**r,'tokens':tok(text,s),'longTokens':tok(text,l),'maskPositions':sorted(sm),'shortMaskPositions':sorted(sm),'longMaskPositions':sorted(lm)})
 st['rows']+=1;st['remainingShortMask']+=len(sm);st['remainingLongMask']+=len(lm)
(P/'quality-train-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out))
rm=json.loads((P/'random-audit-map-private.json').read_text());rs=list(map(json.loads,(P/'random-audit-review.jsonl').read_text().splitlines()));assert len(rs)==len(rm);au=collections.Counter()
for q in rs:
 k=rm[q['reviewId']];s,c=parse(q['short']);l,lc=parse(q['long']);text,g=parse(a[k]['short']);_,h=parse(b[k]['short']);assert s==l==text and lc<=c
 au['rows']+=1;au['uncertain']+=q['confidence']!='high'
 if q['confidence']!='high':continue
 au['highRows']+=1;au['shortExact']+=c==g==h;au['shortTP']+=len(c&g&h);au['shortTotal']+=len(c)+len(g&h)
o={'scope':'Third independent short-disagreement review; accept coherent whole annotation only when endorsed by one reviewer, preserve separate masks, random agreed quality audit. All own training labels.','third':dict(st),'random':{**dict(au),'shortBoundaryAgreementF1':2*au['shortTP']/max(1,au['shortTotal'])},'trainRows':len(out)}
(P/'quality-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
