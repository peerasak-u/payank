"""Additional raw-only within-reserve containment exclusion, before any prediction.
Original 824 raw map stays permanently reserved. No gold labels influence exclusion."""
import json,collections,hashlib,pathlib,re,unicodedata
P=pathlib.Path.cwd();p=P/'held-final-private.jsonl';r=[json.loads(l)for l in p.open()]
a=json.loads((P.parent/'payank-t163-raw-independence/aggregate.json').read_text())['T159']
assert hashlib.sha256(p.read_bytes()).hexdigest()==a['finalHeldSHA256']
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s));grams=lambda t:{t[i:i+5]for i in range(max(0,len(t)-4))}
seen=[];excluded=[]
for row in r:
 s=norm(row['text']);g=grams(s);drop=False
 for q,h in seen:
  n=len(g&h);mn=min(len(g),len(h));mx=max(len(g),len(h))
  if s==q or(min(len(s),len(q))>=12 and(s in q or q in s))or(len(g|h)and n/len(g|h)>=.80)or(mn>=12 and n/mn>=.95 and mn/mx>=.6):drop=True;break
 if drop:excluded.append(row['id']);continue
 seen.append((s,g))
final=[row for row in r if row['id']not in set(excluded)];q=P/'held-scoring-private.jsonl';q.write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n'for x in final))
out={'scope':'Additional within-held raw near-containment filter only, no model or label inspection. Original reserve remains excluded forever. Paired row bootstrap, family/template disjointness not proven.','initialRows':len(r),'removedRows':len(excluded),'keptRows':len(final),'heldSHA256':hashlib.sha256(q.read_bytes()).hexdigest(),'parentSHA256':a['finalHeldSHA256']}
(P/'narrow-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
