import pathlib,json,hashlib,re,collections
P=pathlib.Path(__file__).resolve().parent;mp=json.loads((P/'raw-map-private.json').read_text());raw={r['reviewId']:r['text']for i in range(1,7)for r in map(json.loads,(P/f'raw-batch-{i}.jsonl').read_text().splitlines())}
def cuts(s):
 a=s.split('|');assert all(a) and not any(t.strip() and any(c.isspace()for c in t)for t in a)
 i=0;b=set()
 for t in a:i+=len(t.encode('utf-16-le'))//2;b.add(i)
 return ''.join(a),b,a
def read(side):
 out={}
 for i in range(1,7):
  source={r['reviewId'] for r in map(json.loads,(P/f'raw-batch-{i}.jsonl').read_text().splitlines())}
  a=list(map(json.loads,(P/f'review-{side}{i}.jsonl').read_text().splitlines()));assert len(a)==len(source)
  for r in a:
   k=r['reviewId'];assert k in source and k not in out and r['confidence']in('high','uncertain')
   s,cs,_=cuts(r['short']);l,cl,_=cuts(r['long']);assert s==l==raw[k] and cl<=cs
   out[k]=r
 return out
a=read('a');b=read('b');assert set(a)==set(b)==set(mp)
# Raw-text similarity only, before evaluation. Near duplicate clusters cannot cross fit/held; train members sharing test clusters blocked.
ids=sorted(raw);n=len(ids);par=list(range(n));norm=lambda t:re.sub(r'\s+','',t)
gram=lambda t:{t[i:i+5]for i in range(len(t)-4)}
G=[gram(norm(raw[k]))for k in ids]
def root(i):
 while i!=par[i]:par[i]=par[par[i]];i=par[i]
 return i
for i in range(n):
 for j in range(i):
  if len(G[i]&G[j])/max(1,len(G[i]|G[j]))>=.72:par[root(i)]=root(j)
groups=collections.defaultdict(list)
for i,k in enumerate(ids):groups[root(i)].append(k)
partition={}
for group in groups.values():
 if any(mp[k]['partition'] in ('fit','held') for k in group):
  split='fit' if int(hashlib.sha256(('T63-split:'+min(group)).encode()).hexdigest()[:8],16)%2 else 'held'
  for k in group:partition[k]=split if mp[k]['partition'] in ('fit','held') else 'blocked'
 else:
  for k in group:partition[k]='train'
count=collections.Counter();out=[];reject=[];sources=collections.defaultdict(collections.Counter)
for k,r in a.items():
 q=b[k];text,s,st=cuts(r['short']);_,l,lt=cuts(r['long']);_,s2,_=cuts(q['short']);_,l2,_=cuts(q['long']);diff=s^s2|l^l2
 for c in (count,sources[mp[k]['source']]):
  c['rows']+=1;c['shortExact']+=s==s2;c['longExact']+=l==l2;c['bothExact']+=not diff;c['shortTP']+=len(s&s2);c['shortTotal']+=len(s)+len(s2);c['longTP']+=len(l&l2);c['longTotal']+=len(l)+len(l2)
 why=None
 if r['confidence']!='high' or q['confidence']!='high':why='uncertain'
 elif partition[k]=='blocked':why='near_family_overlap'
 elif partition[k]!='train' and diff:why='held_disagreement'
 elif len(diff)>max(2,round(.15*len(text))):why='many_disagreements'
 if why:count[why]+=1;reject.append({'id':k,'reason':why,'a':r,'b':q});continue
 out.append({'id':k,'category':'source-real','domain':mp[k]['source'],'source':mp[k]['source'],'family':mp[k]['family'],'text':text,'textSha256':mp[k]['textSha256'],'tokens':st,'longTokens':lt,'short':r['short'],'long':r['long'],'partition':partition[k],'license':mp[k]['license'],'maskPositions':sorted(diff),'reviewStatus':'partial_consensus'if diff else'exact_consensus'})
 count['accepted']+=1;count['acceptedPartial']+=bool(diff)
(P/'before-legal-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out));(P/'quarantine-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in reject))
def metric(c):return {**c,'shortBoundaryAgreementF1':2*c['shortTP']/c['shortTotal'],'longBoundaryAgreementF1':2*c['longTP']/c['longTotal']}
summary={'scope':'Two fresh-context independent AI annotations of natural licensed raw text, no external teacher. Original source preserved. Source-similarity clusters guard split; previously frozen fit/held groups stay evaluation-only, no train migration; masks for train disagreement, exact consensus for fit/held. Not human gold.','overall':metric(count),'by_source':{k:metric(v)for k,v in sources.items()},'by_partition':dict(collections.Counter(r['partition']for r in out)),'maskedPositions':sum(len(r['maskPositions'])for r in out),'rawClusters':len(groups)}
(P/'consensus-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
