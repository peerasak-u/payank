"""Exclude train duplicates, held families and exact/contained test inputs before teacher inference.
No benchmark scores or labels are used. Public output is aggregate only."""
import os,pathlib,json,hashlib,re,unicodedata,collections
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));B=R/'verification/benchmark';src=R/'arena-distill/t21-pseudo-combined/pseudo-texts.jsonl'
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s));sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
hard={norm(json.loads(l)['text'])for l in open(R/'quality-t23-refine/train.jsonl')};dev={norm(json.loads(l)['text'])for l in open(R/'t18-repair-data/dev.jsonl')};part=json.load(open(R/'arena-t26-lexical-dropout/partition-private.json'));reserved=set().union(*(set(g['signatures'])for g in part['groups']))
checks=json.load(open(B/'checksums.json'));test=set();idx=collections.defaultdict(set)
for n in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 q=B/'data'/f'{n}.jsonl';assert sha(q)==checks[q.name]
 for l in q.open():
  s=norm(json.loads(l)['text']);test.add(s)
  if len(s)>=32:idx[s[:12]].add(s)
for s in dev:
 if len(s)>=32:idx[s[:12]].add(s)
out=[];stats=collections.Counter();by=collections.Counter();seen=set()
for l in src.open():
 r=json.loads(l);s=norm(r['text'])
 if r.get('license','').lower().find('nc')>=0:stats['noncommercial']+=1;continue
 if not s or s in seen or s in hard:stats['duplicate_training']+=1;continue
 if s in test or s in dev:stats['exact_holdout']+=1;continue
 if any(t in r['text']for t in reserved):stats['reserved_signature']+=1;continue
 if any(s.startswith(x,j)for j in range(max(0,len(s)-31))for x in idx.get(s[j:j+12],())):stats['contains_holdout']+=1;continue
 if len(s)>=32 and any(s in t for t in dev):stats['contained_in_dev']+=1;continue
 # Full reverse official containment check via length-filter, only for substantial pseudo row.
 if len(s)>=32 and any(s in t for t in test if len(t)>=len(s)):stats['contained_in_official']+=1;continue
 seen.add(s);out.append({'text':r['text'],'source':r['source'],'license':r['license'],'id':len(out)});by[r['source']]+=1
(P/'pseudo-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out))
meta={'sourceSha256':sha(src),'inputRows':sum(1 for _ in src.open()),'acceptedRows':len(out),'characters':sum(len(r['text'])for r in out),'bySource':by,'excluded':stats,'scope':'Source-licensed prior pseudo pool, exact normalized and contained full-row min32 checks against hard/independent/official, reserved family signatures excluded. No benchmark labels or scores read or used beyond exclusion.'}
(P/'corpus-aggregate.json').write_text(json.dumps(meta,indent=2));print(meta)
