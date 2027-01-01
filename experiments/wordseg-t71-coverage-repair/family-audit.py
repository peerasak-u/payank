"""Additional cross-author focal-family leakage guard. Raw text and family metadata only."""
import collections,json,pathlib,re
P=pathlib.Path(__file__).resolve().parent
rows=list(map(json.loads,(P/'legal-private.jsonl').read_text().splitlines()))
normalize=lambda x:re.sub(r'\s+','',x)
groups=collections.defaultdict(list)
for r in rows:groups[r['family']].append(r)
anchors={}
for f,g in groups.items():
 texts=[normalize(r['text']) for r in g]
 literal=[s for s in re.findall(r'[\u0e01-\u0e5b]{4,}',str(f)) if any(s in t for t in texts)]
 if literal:anchors[f]=max(literal,key=len);continue
 if len(g)<2:continue
 s=min(texts,key=len)
 candidates={s[i:i+k] for k in range(4,min(18,len(s))+1) for i in range(len(s)-k+1) if all(s[i:i+k] in t for t in texts)}
 if candidates:
  # Limit derived anchors to uncommon shared strings; do not call these gold family IDs.
  for a in sorted(candidates,key=lambda x:(-len(x),x)):
   freq=sum(any(a in normalize(x['text']) for x in h) for h in groups.values())
   if freq<=6 and not a[0] in 'ะัาำิีึืฺุู็่้๊๋์ํ':anchors[f]=a;break
reserved={a for f,a in anchors.items() if groups[f][0]['partition']!='train'}
train=[r for r in rows if r['partition']=='train'];blocked=[]
for r in train:
 if any(a in normalize(r['text']) for a in reserved):blocked.append({'source':r['source'],'id':r['id'],'reason':'cross_author_held_family_anchor'})
(P/'family-block-private.json').write_text(json.dumps(blocked,indent=2,ensure_ascii=False))
out={'scope':'Raw-text-only leakage guard for declared focal families. Singleton families may lack extractable anchors; no claim all words are unseen. Actual OOV metric planned separately.','groups':len(groups),'derivedOrLiteralAnchors':len(anchors),'reservedAnchorCount':len(reserved),'blockedTrainRows':len(blocked)}
(P/'family-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
