import json,pathlib,collections,hashlib,re
P=pathlib.Path(__file__).resolve().parent
rows=list(map(json.loads,(P/'legal-private.jsonl').read_text().splitlines()));by={(r['source'],r['id']):r for r in rows};mapping=json.loads((P/'blind-map-private.json').read_text());blocked={(r['source'],r['id']) for r in json.loads((P/'family-block-private.json').read_text())}
def cuts(v):
 a=v.split('|');assert all(a) and not any(t.strip() and any(c.isspace()for c in t)for t in a)
 i=0;s=set()
 for t in a:i+=len(t);s.add(i)
 return ''.join(a),s
stats=collections.Counter();agg=collections.defaultdict(collections.Counter);kinds=collections.defaultdict(collections.Counter);allreview={}; disagreements=[];out=[]
for i in range(1,7):
 f=P/f'blind-review-{i}.jsonl';assert f.exists(),f
 inp={r['reviewId']:r['text'] for r in map(json.loads,(P/f'blind-batch-{i}.jsonl').read_text().splitlines())}
 a=list(map(json.loads,f.read_text().splitlines()));assert len(a)==len(inp),f
 for r in a:
  k=r['reviewId'];assert k not in allreview and k in inp
  s,cs=cuts(r['short']);l,cl=cuts(r['long']);assert s==l==inp[k] and cl<=cs
  assert r['confidence'] in ('high','uncertain');allreview[k]=r
assert set(allreview)==set(mapping)
for k,v in mapping.items():
 r=by[(v['source'],v['id'])];q=allreview[k]
 s,cs=cuts(r['short']);l,cl=cuts(r['long']);p,rs=cuts(q['short']);p2,rl=cuts(q['long']);assert s==l==p==p2 and hashlib.sha256(s.encode()).hexdigest()==v['textSha256']
 diffShort=cs^rs;diffLong=cl^rl;mask=diffShort|diffLong
 for a in [stats,agg[r['source']],kinds[r['domain']]]:
  a['rows']+=1;a['shortExact']+=not diffShort;a['longExact']+=not diffLong;a['bothExact']+=not mask;a['reviewerUncertain']+=q['confidence']=='uncertain';a['shortTP']+=len(cs&rs);a['shortTotal']+=len(cs)+len(rs);a['longTP']+=len(cl&rl);a['longTotal']+=len(cl)+len(rl)
 if mask or q['confidence']!='high':disagreements.append({'reviewId':k,'row':r,'review':q,'shortDisagree':sorted(diffShort),'longDisagree':sorted(diffLong)})
 if q['confidence']!='high':stats['quarantinedReviewerUncertain']+=1;continue
 if r['partition']!='train' and diffShort:stats['quarantinedNonTrainDisagreement']+=1;continue
 if r['partition']=='train' and (r['source'],r['id']) in blocked:stats['quarantinedFamilyLeak']+=1;continue
 if len(mask)>max(2,round(.15*r['legalPositions'])):stats['quarantinedManyDisagreements']+=1;continue
 # For training partial rows, contested positions omitted from both criteria. No guessed resolution.
 out.append({**r,'maskPositions':sorted(diffShort),'shortMaskPositions':sorted(diffShort),'longMaskPositions':sorted(diffLong),'reviewStatus':'partial_consensus' if mask else 'exact_consensus','reviewId':k})
 stats['accepted']+=1;stats['acceptedPartial']+=bool(mask);stats['acceptedExact']+=not mask
(P/'dataset-final-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out))
(P/'train-final-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out if r['partition']=='train'))
(P/'review-disagreements-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in disagreements))
def metrics(c):
 n=dict(c);n['shortBoundaryAgreementF1']=2*c['shortTP']/max(1,c['shortTotal']);n['longBoundaryAgreementF1']=2*c['longTP']/max(1,c['longTotal']);return n
meta={'scope':'Two independent AI annotators, second sees only original text in fresh-context task. Reviewer-uncertain rows quarantined. Fit/held require exact short agreement; long-only differences are masked separately and are not used as whole-sequence long gold. Train partial agreement permitted only with separate S/L masks at differing positions and >=85% stable legal positions (allow up to two for short texts). Cross-family overlap blocked raw-text-only. Not human gold.','overall':metrics(stats),'by_author':{k:metrics(v)for k,v in agg.items()},'by_domain':{k:metrics(v)for k,v in kinds.items()},'by_partition':dict(collections.Counter(r['partition']for r in out)),'by_partition_review':{p:dict(collections.Counter(r['reviewStatus']for r in out if r['partition']==p))for p in ['train','fit','held']},'chars':sum(len(r['text'])for r in out),'maskedPositions':sum(len(r['maskPositions'])for r in out),'distinctFamilies':len({r['family']for r in out}),'datasetSha256':hashlib.sha256((P/'dataset-final-private.jsonl').read_bytes()).hexdigest()}
(P/'consensus-aggregate.json').write_text(json.dumps(meta,indent=2)+'\n');print(json.dumps(meta,indent=2))
