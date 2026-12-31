import json,collections,pathlib
P=json.load(open('../arena-t26-lexical-dropout/partition-private.json'))
S=set().union(*(set(g['signatures'])for g in P['groups']))
def sig(t):return {t[i:i+5]for i in range(len(t)-4)}
p=pathlib.Path('synthetic-train-private.jsonl');q=pathlib.Path('replay-train-private.jsonl')
a=[json.loads(l)for l in p.open()];b=[json.loads(l)for l in q.open()]
assert len(a)==len(b)
bad=[(x,y)for x,y in zip(a,b)if sig(x['text'])&S or sig(y['text'])&S]
keep=[(x,y)for x,y in zip(a,b)if not(sig(x['text'])&S or sig(y['text'])&S)]
c=collections.Counter(x['kind']for x,y in keep)
for x,y in keep:x['weight']=y['weight']=3*len(keep)/(2*c[x['kind']])
for f,rs in [(p,[x for x,y in keep]),(q,[y for x,y in keep])]:f.write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in rs))
assert all(not (sig(x['text'])&S or sig(y['text'])&S)for x,y in keep)
m=json.load(open('split-aggregate.json'));m['preAuditTrainRows']=len(a);m['removedPairsDueToNaturalFamilySignatureOverlap']=len(bad);m['removedSyntheticKinds']=dict(collections.Counter(x['kind']for x,y in bad));m['rowsBySplitKind']['train']=dict(c);m['replayTrainRows']=len(keep);m['trainWeightsByKind']={k:3*len(keep)/(2*v) for k,v in c.items()};m['matchedReplayWeightSum']=sum(y['weight']for x,y in keep);m['meanCharLengthSynthetic']=sum(len(x['text'])for x,y in keep)/len(keep);m['meanCharLengthReplay']=sum(len(y['text'])for x,y in keep)/len(keep);m['familyCounts']['train']=len({x['family']for x,y in keep})
for typ in m['familyCountsByType']:
 m['familyCountsByType'][typ]['train']=len({x['family']for x,y in keep if x['type']==typ})
m['naturalFamilySignatureOverlapAfterCorrection']=0
pathlib.Path('split-aggregate.json').write_text(json.dumps(m,indent=2));print(m)
