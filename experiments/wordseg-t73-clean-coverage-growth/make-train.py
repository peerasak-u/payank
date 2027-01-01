import pathlib,json,hashlib,collections
P=pathlib.Path.cwd();W=P.parent
base=list(map(json.loads,(W/'payank-t69-clean-targeted-growth/clean-train-private.jsonl').read_text().splitlines()))
new=list(map(json.loads,(W/'payank-t71-coverage-repair/quality-train-private.jsonl').read_text().splitlines()))
out=[];seen=set()
for name,rows in [('T69-targeted',base),('T71-coverage',new)]:
 for r in rows:
  h=hashlib.sha256(r['text'].encode()).hexdigest()
  if h in seen:continue
  seen.add(h);out.append({**r,'source':name,'partition':'train'})
(P/'clean-train-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out));o={'scope':'T73 clean-only coverage growth from pristine T69 seed + stratified T71 targeted new data and third reviews. Separate task masks, original quality seed preserved. No legacy weak labels or external teacher, no benchmark training.','rows':len(out),'by_source':dict(collections.Counter(r['source']for r in out)),'shortMasked':sum(len(r.get('shortMaskPositions',[]))for r in out),'longMasked':sum(len(r.get('longMaskPositions',[]))for r in out),'chars':sum(len(r['text'])for r in out)};(P/'clean-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
