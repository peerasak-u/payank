import pathlib,json,hashlib,collections
P=pathlib.Path.cwd();W=P.parent
base=list(map(json.loads,(W/'payank-t73-clean-coverage-growth/clean-train-private.jsonl').read_text().splitlines()))
new=list(map(json.loads,(W/'payank-t72-broad-reannotation/quality-train-private.jsonl').read_text().splitlines()))
out=[];seen=set()
for name,rows in [('T73-coverage',base),('T72-broad',new)]:
 for r in rows:
  h=hashlib.sha256(r['text'].encode()).hexdigest()
  if h in seen:continue
  seen.add(h);out.append({**r,'source':name,'partition':'train'})
(P/'clean-train-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out));o={'scope':'T75 clean-only broad growth from v4 + newly reannotated broad old raw passages, no old labels. Separate task masks, original quality seed preserved. No legacy weak labels or external teacher, no benchmark training.','rows':len(out),'by_source':dict(collections.Counter(r['source']for r in out)),'shortMasked':sum(len(r.get('shortMaskPositions',[]))for r in out),'longMasked':sum(len(r.get('longMaskPositions',[]))for r in out),'chars':sum(len(r['text'])for r in out)};(P/'clean-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
