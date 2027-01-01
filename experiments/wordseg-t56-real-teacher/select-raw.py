"""Select independently sourced raw text only; not teacher labels. No official scoring. Source-licensed prior audited pool."""
import pathlib,json,hashlib,re,collections
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(__import__('os').environ['PAYANK_WORKDIR']);B=R/'verification/benchmark'
norm=lambda s:re.sub(r'\s+','',s)
# Exclude all authored T54/T55 accepted rows, prior independent, old train and official text. No labels consumed.
exclude=set()
for f in [W/'payank-t54-own-teacher/legal-private.jsonl',W/'payank-t55-mixed-teacher/legal-private.jsonl',R/'t18-repair-data/dev.jsonl',R/'quality-t23-refine/train.jsonl']:
 for l in f.open():exclude.add(norm(json.loads(l)['text']))
checks=json.loads((B/'checksums.json').read_text())
for name in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 f=B/'data'/f'{name}.jsonl';assert hashlib.sha256(f.read_bytes()).hexdigest()==checks[f.name]
 for l in f.open():exclude.add(norm(json.loads(l)['text']))
# prior pool already has full-row exact and containment audit; recheck against new authored data and existing test.
new=[norm(json.loads(l)['text'])for p in [W/'payank-t54-own-teacher/legal-private.jsonl',W/'payank-t55-mixed-teacher/legal-private.jsonl']for l in p.open()]
source=W/'payank-t52-broad-teacher/pseudo-private.jsonl';data=list(map(json.loads,source.read_text().splitlines()));groups=collections.defaultdict(list);seen=set()
for r in data:
 t=r['text'];s=norm(t)
 if not 20<=len(t)<=110 or not re.search('[ก-ฮ]',t) or len(s)<15:continue
 if s in exclude or s in seen:continue
 if len(s)>=32 and any(s in a or a in s for a in new if len(a)>=32):continue
 seen.add(s);groups[r['source']].append(r)
quota={'pseudo-tatoeba-fresh':120,'pseudo-massive-fresh':120,'pseudo-lotusdis-fresh':120,'pseudo-oasst2-fresh':40}
out=[]
for src,k in quota.items():
 a=sorted(groups[src],key=lambda r:hashlib.sha256(('T56-v1:'+r['text']).encode()).hexdigest())[:k]
 out.extend(a)
out.sort(key=lambda r:hashlib.sha256(('T56-shuffle:'+r['text']).encode()).hexdigest())
meta={};orders=[]
for i,r in enumerate(out):
 k=f'R{i+1:03}';partition='train' if int(hashlib.sha256(('T56-partition:'+r['text']).encode()).hexdigest()[:8],16)%100<75 else 'held'
 meta[k]={'source':r['source'],'license':r['license'],'partition':partition,'textSha256':hashlib.sha256(r['text'].encode()).hexdigest()};orders.append({'reviewId':k,'text':r['text']})
for i in range(3):
 (P/f'raw-batch-{i+1}.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n'for x in orders[i::3]))
(P/'raw-map-private.json').write_text(json.dumps(meta,indent=2))
summary={'scope':'Only raw source text from previously audited T52 pseudo pool, no LATTE logits or labels read. New authored and benchmark normalized text excluded. Source license preserved, private data. Split before second annotation.','rows':len(out),'sources':dict(collections.Counter(x['source']for x in out)),'partition':dict(collections.Counter(x['partition']for x in meta.values())),'chars':sum(len(r['text'])for r in out)}
(P/'source-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print(summary)
