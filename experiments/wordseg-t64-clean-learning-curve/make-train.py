import pathlib,json,hashlib,collections
P=pathlib.Path(__file__).resolve().parent;W=P.parent
base=list(map(json.loads,(W/'payank-t61-clean-room/clean-train-private.jsonl').read_text().splitlines()))
new=[r for r in map(json.loads,(W/'payank-t63-clean-expansion/dataset-final-private.jsonl').read_text().splitlines())if r['partition']=='train']
seen=set();out=[]
for name,rows in [('T61-seed',base),('T63-new',new)]:
 for r in rows:
  h=hashlib.sha256(r['text'].encode()).hexdigest()
  if h in seen:continue
  seen.add(h);out.append({'id':len(out),'source':name,'text':r['text'],'tokens':r['tokens'],'longTokens':r['longTokens'],'maskPositions':r.get('maskPositions',[]),'partition':'train'})
(P/'clean-train-private.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n'for x in out));o={'scope':'Clean-only learning curve, T61 exact 2329 dual-reviewed seed + newly dual-reviewed T63 natural licensed train, no legacy labels or pretrained weights. Same zero-init recipe.','rows':len(out),'by_source':dict(collections.Counter(x['source']for x in out)),'maskedPositions':sum(len(x['maskPositions'])for x in out),'chars':sum(len(x['text'])for x in out)};(P/'clean-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
