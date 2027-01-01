"""T67 independent third review of short-disagreement rows; random accepted audit; no held changes."""
import pathlib,json,collections
P=pathlib.Path.cwd();rows=list(map(json.loads,(P/'dataset-final-private.jsonl').read_text().splitlines()));b={r['reviewId']:r for i in range(1,7)for r in map(json.loads,(P/f'blind-review-{i}.jsonl').read_text().splitlines())};mp=json.loads((P/'third-map-private.json').read_text());third={}
def parse(v):
 i=0;c=set()
 for t in v.split('|'):assert t;i+=len(t.encode('utf-16-le'))//2;c.add(i)
 return v.replace('|',''),c
def tokenize(s,c):
 z=s.encode('utf-16-le');last=0;out=[]
 for i in sorted(c|{len(z)//2}):
  if i<=last:continue
  out.append(z[last*2:i*2].decode('utf-16-le'));last=i
 assert ''.join(out)==s and all(out);return out
for f in P.glob('third-review-*.jsonl'):
 for r in map(json.loads,f.read_text().splitlines()):
  k=r['reviewId'];assert k in mp and k not in third;third[k]=r
assert set(mp)==set(third);t={mp[k]:v for k,v in third.items()}
out=[];stats=collections.Counter()
for r in rows:
 if r['partition']!='train':continue
 k=r['reviewId'];q=b[k];text,a=parse(r['short']);_,l=parse(r['long']);_,bs=parse(q['short']);_,bl=parse(q['long']);sm=set(r['shortMaskPositions']);lm=set(r['longMaskPositions']);s=set(a);ll=set(l);z=t.get(k)
 if z:
  stats['thirdRows']+=1;tz,c=parse(z['short']);tl,cl=parse(z['long']);assert tz==tl==text and cl<=c
  if z['confidence']=='high':
   stats['thirdHigh']+=1
   ns=set(a);nl=set(l)
   for p in sm:
    if p in c:ns.add(p)
    else:ns.discard(p)
   for p in lm:
    if p in cl:nl.add(p)
    else:nl.discard(p)
   # Do not synthesize an unendorsed segmentation from independent local votes.
   if ns in (a,bs,c):
    s=ns;stats['shortResolved']+=len(sm);stats['shortChanged']+=len(a^s);sm=set()
   else:stats['shortIncoherentSkipped']+=len(sm)
   if nl in (l,bl,cl) and nl<=s:
    ll=nl;stats['longResolved']+=len(lm);lm=set()
   else:stats['longIncoherentSkipped']+=len(lm)
  else:stats['thirdUncertain']+=1
 for p in ll-s:ll.discard(p);lm.add(p);stats['nestedLongMasked']+=1
 out.append({**r,'tokens':tokenize(text,s),'longTokens':tokenize(text,ll),'maskPositions':sorted(sm),'shortMaskPositions':sorted(sm),'longMaskPositions':sorted(lm)})
 stats['rows']+=1;stats['remainingShortMasks']+=len(sm);stats['remainingLongMasks']+=len(lm)
(P/'quality-train-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out))
# Random audit of previously agreed rows: report reviewer disagreement, not human defect rate. Separate from newly targeted repair.
rm=json.loads((P/'random-audit-map-private.json').read_text());d={r['reviewId']:r for r in rows};rs=list(map(json.loads,(P/'random-audit-review.jsonl').read_text().splitlines()));assert len(rs)==len(rm);audit=collections.Counter()
for q in rs:
 r=d[rm[q['reviewId']]];s,c=parse(q['short']);l,lc=parse(q['long']);text,g=parse(r['short']);_,h=parse(b[rm[q['reviewId']]]['short']);assert s==l==text and lc<=c
 audit['rows']+=1;audit['uncertain']+=q['confidence']!='high'
 if q['confidence']!='high':continue
 audit['highRows']+=1;audit['shortExact']+=c==g==h;audit['shortTP']+=len(c&g&h);audit['shortTotal']+=len(c)+len(g&h)
 if (g^h):audit['unexpectedDualDiff']+=1
o={'scope':'Third blind annotation on T67 training short-disagreement rows; only resolve if complete resulting short/long segmentation endorsed by at least one of three, legal/nested audit follows. Prior dual exact random audit, not human gold. No held labels changed.','third':dict(stats),'random':{**dict(audit),'shortBoundaryAgreementF1':2*audit['shortTP']/max(1,audit['shortTotal'])},'trainRows':len(out)}
(P/'quality-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
