import json,hashlib,random,collections,pathlib,re,unicodedata
rd=lambda p:[json.loads(l)for l in open(p)]
hard=rd('../t23-refine-data/train.jsonl');external=rd('../t18-repair-data/dev.jsonl')
synTr,synFit,synHeld=[rd('synthetic-'+s+'-private.jsonl')for s in ['train','fit','held']]
sig=lambda t:{t[i:i+5]for i in range(len(t)-4)}
evals=synFit+synHeld;reserved=set().union(*(sig(r['target'])for r in evals))
pool=[i for i,r in enumerate(hard)if not sig(r['text'])&reserved]
assert all(not sig(s['text'])&reserved for s in synTr)
assert not any(r['target'] in s['text'] for r in evals for s in synTr)
# independent natural fit/held only. Exact normalized independent-text overlap must be absent.
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
extnorm={norm(r['text'])for r in external}
exact=[i for i in pool if norm(hard[i]['text'])in extnorm]
pool=[i for i in pool if i not in set(exact)]
assert not any(norm(s['text'])in extnorm for s in synTr)
fit=[i for i,r in enumerate(external)if int(r['textSha256'][:2],16)%2==0];held=[i for i,r in enumerate(external)if int(r['textSha256'][:2],16)%2==1]
assert len(fit)==165 and len(held)==174
# Equal weights and length-matched replay from filtered hard pool.
reviewed=[hard[i]for i in pool if hard[i].get('qualityReviewed',False)or hard[i]['source'].startswith('authored-')or 'reviewed'in hard[i]['source']]
random.Random(302026).shuffle(reviewed);bylen=collections.defaultdict(list)
for r in reviewed:bylen[len(r['text'])].append(r)
used=set();replay=[]
for x in synTr:
 n=len(x['text']);r=next(r for k in sorted(bylen,key=lambda k:abs(n-k))for r in bylen[k]if r['text']not in used);used.add(r['text']);replay.append({'text':r['text'],'tokens':r['tokens'],'source':'authored-t29-contrast','weight':x['weight'],'qualityReviewed':True})
assert len(replay)==len(synTr) and not any(sig(s['text'])&reserved for s in replay)
pathlib.Path('replay-train-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in replay))
P={'train':pool,'fit':fit,'held':held};pathlib.Path('partition-private.json').write_text(json.dumps(P))
M={'allHard':len(hard),'hardRowsRemovedForSyntheticFitHeldSignatures':len(hard)-len(pool)-len(exact),'hardRowsRemovedForIndependentExactOverlap':len(exact),'hardRowsTrain':len(pool),'syntheticTrainRows':len(synTr),'matchedReplayRows':len(replay),'reservedSyntheticFitHeldSignatures':len(reserved),'signatureOverlapTrain':0,'independentFitRows':len(fit),'independentHeldRows':len(held),'syntheticFitRows':len(synFit),'syntheticHeldRows':len(synHeld),'meanCharLengthSynthetic':sum(len(r['text'])for r in synTr)/len(synTr),'meanCharLengthReplay':sum(len(r['text'])for r in replay)/len(replay),'hardSha256':hashlib.sha256(pathlib.Path('../t23-refine-data/train.jsonl').read_bytes()).hexdigest(),'note':'Full hard-only pool, no pseudo or official rows loaded for training; fixed independent fit/held and existing synthetic family fit/held. Natural T26 family metrics excluded because full pool includes many formerly reserved groups.'}
pathlib.Path('split-aggregate.json').write_text(json.dumps(M,indent=2));print(M)
