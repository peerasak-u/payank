import pathlib,json,hashlib,collections
P=pathlib.Path('.');R=pathlib.Path('..')
rows=[json.loads(l)for l in (R/'rebuild/v13-private.jsonl').read_text().splitlines()]
supp=[json.loads(l)for l in (R/'T404-provenance-only/verified-provenance-supplement-private.jsonl').read_text().splitlines()]
s={x['rowIndexV13']for x in supp};assert len(s)==7417
fields=['id','text','tokens','longTokens','maskPositions','shortMaskPositions','longMaskPositions','partition','reviewStatus','qualityStatus','short','long','textSha256','reviewId']
def key(r):return hashlib.sha256(json.dumps({k:r.get(k)for k in fields},ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
unresolved=[]
for i,r in enumerate(rows):
 assert r['partition']=='train'
 if r.get('qualityStatus') in ('dual-reviewed','third-reviewed')or i in s:continue
 if r.get('reviewStatus')=='localized_uncertainty_masked':reason='localized_uncertainty'
 elif r.get('short')!='|'.join(r['tokens'])or r.get('long')!='|'.join(r['longTokens']):reason='stale_pipe'
 else:raise AssertionError('unexpected unresolved')
 opaque=hashlib.sha256(('T406-opaque-raw-v1:'+key(r)).encode()).hexdigest()[:24]
 unresolved.append({'id':opaque,'text':r['text'],'rowIndexV13':i,'originalId':r['id'],'exactAnnotationIdentitySHA256':key(r),'reason':reason})
assert len(unresolved)==320 and len({r['id']for r in unresolved})==320 and len({r['text']for r in unresolved})==320
counts=collections.Counter(r['reason']for r in unresolved);assert counts=={'stale_pipe':318,'localized_uncertainty':2}
unresolved.sort(key=lambda r:hashlib.sha256(('T406-batch-order-v1:'+r['id']).encode()).hexdigest())
def write(name,rr):(P/name).write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in rr))
raw=[{k:r[k]for k in ['id','text']}for r in unresolved]
write('raw-private.jsonl',raw)
write('map-private.jsonl',[{k:v for k,v in r.items()if k!='text'}for r in unresolved])
for b in range(4):write(f'raw-b{b}.jsonl',raw[b*80:(b+1)*80])
agg={'unresolvedRows':len(raw),'reasonCounts':dict(counts),'batches':[80]*4,'sourceTrainOnly':True,'uniqueRaw':len({x['text']for x in raw}),'twoIndependentReviewersPerRow':True,'expectedReviewDecisions':640,'numericFeasibility':True,'status':'FROZEN raw-only before review, no labels exposed'}
(P/'inventory-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n')
print(json.dumps(agg,indent=2))
