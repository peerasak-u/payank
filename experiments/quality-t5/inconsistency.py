"""Adjacent Thai token pair vs intact token counts on independent cleaned training only."""
import json,collections,re
from pathlib import Path
P=Path('quality-t5');rows=[json.loads(l) for l in (P/'clean-train.jsonl').open()];tok=collections.Counter();pairs=collections.Counter();src=collections.defaultdict(collections.Counter);TH=re.compile(r'^[ก-ฮะ-ฺเ-๎]+$')
for r in rows:
 ts=r['tokens'];tok.update(w for w in ts if TH.fullmatch(w))
 for a,b in zip(ts,ts[1:]):
  if len(a+b)>=3 and TH.fullmatch(a) and TH.fullmatch(b):pairs[(a,b)]+=1
v=[]
for (a,b),n in pairs.items():
 m=tok[a+b]
 if min(n,m)<5:continue
 v.append({'left':a,'right':b,'splitCount':n,'mergedCount':m,'conflict':min(n,m)})
v.sort(key=lambda x:(x['conflict'],x['splitCount']+x['mergedCount']),reverse=True)
(P/'inconsistency-private.json').write_text(json.dumps(v,ensure_ascii=False,indent=2));print('conflicting pairs',len(v))
for i,x in enumerate(v[:100]):print(i,x['left']+'|'+x['right'],x['splitCount'],x['mergedCount'])
