"""Own newly adjudicated labels only. Never use old weak label values in clean-room arm."""
import pathlib,json,collections,hashlib
P=pathlib.Path(__file__).resolve().parent;W=P.parent;groups={}
for n in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher']:
 groups[n]=[r for r in map(json.loads,(W/n/'dataset-final-private.jsonl').read_text().splitlines())if r['partition']=='train']
for n in ['payank-t58-label-repair','payank-t59-scaled-repair']:
 a=list(map(json.loads,(W/n/'repairs-private.jsonl').read_text().splitlines()))
 groups[n]=[{**r,'partition':'train','maskPositions':r['maskedPositions'],'source':n}for r in a]
out=[];seen=set();oldIds=[]
for n,rows in groups.items():
 for r in rows:
  # No historic targets or model prediction values supplied to clean trainer.
  text=r['text'];k=hashlib.sha256(text.encode()).hexdigest()
  if k in seen:continue
  seen.add(k);out.append({'id':len(out),'source':n,'text':text,'tokens':r['tokens'],'longTokens':r['longTokens'],'maskPositions':r.get('maskPositions',[]),'partition':'train'})
  if 'rowIndex'in r:oldIds.append(r['rowIndex'])
(P/'clean-train-private.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n'for x in out));(P/'exclude-legacy-ids-private.json').write_text(json.dumps(sorted(set(oldIds))))
meta={'scope':'Clean-room from own two-pass annotations only; existing source text can be reannotated but no weak label or pretrained weight is used. Mask all disputed positions. Mixed control uses same clean rows plus remaining old weak rows, excludes reannotated old row IDs to avoid duplicate/conflicting labels.','rows':len(out),'by_source':dict(collections.Counter(x['source']for x in out)),'oldReannotatedIds':len(set(oldIds)),'maskedPositions':sum(len(x['maskPositions'])for x in out),'chars':sum(len(x['text'])for x in out)}
(P/'clean-aggregate.json').write_text(json.dumps(meta,indent=2)+'\n');print(meta)
