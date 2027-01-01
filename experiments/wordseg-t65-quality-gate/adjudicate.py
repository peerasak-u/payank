"""Training-only three-review quality gate. Separate short/long masks; context disagreement is not forced."""
import pathlib,json,collections,hashlib
P=pathlib.Path(__file__).resolve().parent;W=P.parent
state={r['textSha256']:r for r in map(json.loads,(P/'dual-state-private.jsonl').read_text().splitlines())};mapping=json.loads((P/'review-map-private.json').read_text());third={}
def cuts(s):
 a=s.split('|');assert all(a);i=0;c=set()
 for t in a:i+=len(t.encode('utf-16-le'))//2;c.add(i)
 return ''.join(a),c
def tokens(text,cs):
 raw=text.encode('utf-16-le');end=len(raw)//2;last=0;out=[]
 for p in sorted(cs|{end}):
  if p<=last or p>end:continue
  out.append(raw[last*2:p*2].decode('utf-16-le'));last=p
 assert ''.join(out)==text and all(out);return out
for f in P.glob('review-*.jsonl'):
 for r in map(json.loads,f.read_text().splitlines()):
  k=r['reviewId'];assert k in mapping and k not in third;h=mapping[k];s,cs=cuts(r['short']);l,cl=cuts(r['long']);assert s==l==state[h]['row']['text'] and cl<=cs
  third[k]=r
assert set(third)==set(mapping),(len(third),len(mapping))
byhash={mapping[k]:r for k,r in third.items()}
ctxmap=json.loads((P/'context-review-map-private.json').read_text());ctx={}
for r in map(json.loads,(P/'context-review.jsonl').read_text().splitlines()):
 k=r['caseId'];assert k in ctxmap and k not in ctx
 assert r['shortCut'] in (0,1,None) and r['longCut']in(0,1,None) and not(r['shortCut']==0 and r['longCut']==1)
 ctx[k]=r
assert set(ctx)==set(ctxmap)
contextBy={(v['textSha256'],v['position']):ctx[k]for k,v in ctxmap.items()}
flagged={(h,p)for q in json.loads((P/'context-conflicts-private.json').read_text())for h,p,_ in q['positions']}
stats=collections.Counter();out=[]
for h,x in state.items():
 r=x['row'];v=x['review'];_,a=cuts(v['a']);_,b=cuts(v['b']);_,al=cuts(v['la']);_,bl=cuts(v['lb'])
 s=set(a);l=set(al);sm=set(x['shortMask']);lm=set(x['longMask']);oldm=set(r['maskPositions'])
 q=byhash.get(h);high=q and q['confidence']=='high';c=cl=None
 if q:
  stats['thirdReviewedRows']+=1
  if high:_,c=cuts(q['short']);_,cl=cuts(q['long']);stats['thirdHighRows']+=1
  else:stats['thirdUncertainRows']+=1
 def setv(S,p,d):
  if d:S.add(p)
  else:S.discard(p)
 for name,S,mask,A,B,C in [('short',s,sm,a,b,c),('long',l,lm,al,bl,cl)]:
  if C is not None:
   stats[name+'ThirdDisagreeStable']+=len((A^C)-(A^B))
   for p in list(mask):
    if (p in A)!=(p in B): # independent third supplies the 2-of-3 deciding vote
     val=p in C;setv(S,p,val);mask.remove(p);stats[name+'ResolvedThird']+=1
     if (p in A)!=val:stats[name+'ChangedByThird']+=1
  for hh,p in flagged:
   if hh!=h:continue
   z=contextBy.get((h,p));d=None if not z or z['confidence']!='high'else z[name+'Cut']
   if d is None:
    mask.add(p);stats[name+'ContextMasked']+=1;continue
   # Context reviewer is a separate independent vote. Conflicting decisions remain masked;
   # context-specific variation can be legitimate, never force other occurrences.
   if p in mask and (p in A)!=(p in B):
    setv(S,p,bool(d));mask.discard(p);stats[name+'ResolvedContext']+=1
   elif bool(d)!=(p in S):
    mask.add(p);stats[name+'ContextMasked']+=1
   else:stats[name+'ContextConfirmed']+=1
 # Long structure must be a coarsening of short even after independent decisions.
 for p in l-s:l.discard(p);lm.add(p);stats['longNestedMask']+=1
 short=tokens(r['text'],s);long=tokens(r['text'],l)
 stats['oldUnionMask']+=len(oldm);stats['newShortMask']+=len(sm);stats['newLongMask']+=len(lm);stats['shortBoundaryChanges']+=len(a^s);stats['longBoundaryChanges']+=len(al^l)
 stats['rows']+=1;out.append({**r,'tokens':short,'longTokens':long,'maskPositions':sorted(sm),'shortMaskPositions':sorted(sm),'longMaskPositions':sorted(lm),'qualityStatus':'third-reviewed'if q else'dual-reviewed'})
(P/'seed-quality-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out))
# T63 new training rows: split short/long masks using both independent raw annotations, no third-decisions inferred.
Q=W/'payank-t63-clean-expansion';a={r['reviewId']:r for f in Q.glob('review-a*.jsonl')for r in map(json.loads,f.read_text().splitlines())};b={r['reviewId']:r for f in Q.glob('review-b*.jsonl')for r in map(json.loads,f.read_text().splitlines())}
new=[];count=collections.Counter()
for r in map(json.loads,(Q/'dataset-final-private.jsonl').read_text().splitlines()):
 if r['partition']!='train':continue
 aa=a[r['id']];bb=b[r['id']];_,sa=cuts(aa['short']);_,sb=cuts(bb['short']);_,la=cuts(aa['long']);_,lb=cuts(bb['long']);m=set(r['maskPositions']);sm=(sa^sb)&m;lm=(la^lb)&m;sm|=m-((sa^sb)|(la^lb))
 count['rows']+=1;count['oldUnionMask']+=len(m);count['newShortMask']+=len(sm);count['newLongMask']+=len(lm)
 new.append({'id':'T63-'+r['id'],'source':'T63-new','text':r['text'],'tokens':r['tokens'],'longTokens':r['longTokens'],'maskPositions':sorted(sm),'shortMaskPositions':sorted(sm),'longMaskPositions':sorted(lm),'partition':'train','qualityStatus':'dual-reviewed'})
allrows=out+new;seen=set();result=[]
for r in allrows:
 h=hashlib.sha256(r['text'].encode()).hexdigest()
 if h in seen:continue
 seen.add(h);result.append(r)
(P/'clean-train-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in result))
summary={'scope':'Three independent AI annotations on 747 training rows and separate raw-context review 49 groups from 2329 seed rows. Short and long mask separately. Majority only at previously contested positions; conflict with separate context reviewer remains masked. Confirmed context-dependent cases not forcibly unified. New T63 rows derive separate masks from dual review. No held/test raw used; not human-gold.','seed':dict(stats),'new':dict(count),'combinedRows':len(result),'combinedShortMask':sum(len(r['shortMaskPositions'])for r in result),'combinedLongMask':sum(len(r['longMaskPositions'])for r in result),'qualitySha256':hashlib.sha256((P/'clean-train-private.jsonl').read_bytes()).hexdigest()}
(P/'adjudication-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
