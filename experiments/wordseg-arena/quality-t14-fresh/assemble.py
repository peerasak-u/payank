"""Append fresh independently blind-reviewed MASSIVE train sentences. Private licensed raw corpus."""
import json,pathlib,hashlib,unicodedata,collections
p=pathlib.Path('quality-t14-fresh');s=pathlib.Path('arena-corpus-new/massive')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
base=pathlib.Path('quality-t13-fresh/train.jsonl');assert sha(base)=='3a43639f6ef812341a85b7da32ce8aad5865d338459ad175249d57b58c1984de'
assert sha(s/'selected-raw.jsonl')=='0ce71a25251921cf315e5953c18443a4151a616af2e2cae0a1a9c4621e4d2906'
assert sha(s/'review-gold.jsonl')=='77fe7f19a0bc2fad60ba81d1a7031a142f979ee2edef3f2bde1b12f76a2aac01'
assert sha(s/'reserve-ids.jsonl')=='9fc17321255443dea21b6f854a5422114830143a60f4f03ae3353f3436af90a0'
raw={str(r['massiveId']):r for r in map(json.loads,(s/'selected-raw.jsonl').open())};assert len(raw)==1138
res=[]
for x in map(json.loads,(s/'reserve-ids.jsonl').open()):
 if isinstance(x,list):res.append(str(x[0]))
 elif isinstance(x,dict):res.append(str(x['massiveId']))
 else:res.append(str(x))
assert len(set(res))==25
norm=lambda t:''.join(c for c in unicodedata.normalize('NFC',t) if not c.isspace());seen={norm(r['text']) for r in map(json.loads,base.open())}
for f in ['s3/data/train.jsonl','s3/data/dev.jsonl','arena-distill/pseudo-new/pseudo-texts.jsonl','arena-distill/pseudo-tatoeba/pseudo-texts.jsonl']:
 seen.update(norm(r['text']) for r in map(json.loads,open(f)))
hashes=set(pathlib.Path('arena-corpus-new/reserve-membership-sha256.txt').read_text().splitlines())
thai=lambda c:'\u0e01'<=c<='\u0e3a' or '\u0e40'<=c<='\u0e4e'
out=[];used=set()
for i,h,c in map(json.loads,(s/'review-gold.jsonl').open()):
 i=str(i);assert i not in res and i not in used;used.add(i);r=raw[i];t=r['text'];assert hashlib.sha256(t.encode()).hexdigest()==h;nt=norm(t);assert nt not in seen and hashlib.sha256(nt.encode()).hexdigest() not in hashes;seen.add(nt)
 o={0:0};a=0
 for j,ch in enumerate(t):a+=len(ch.encode('utf-16-le'))//2;o[a]=j+1
 assert c==sorted(set(c)) and all(x in o and 0<x<a for x in c)
 for x in c:
  j=o[x];assert not(thai(t[j-1]) and thai(t[j]) and (t[j] in 'ัิีึืฺุู็่้๊๋์ํ๎' or t[j-1] in 'เแโใไ'))
 pts=[0]+c+[a];tokens=[t[o[x]:o[y]] for x,y in zip(pts,pts[1:])];assert ''.join(tokens)==t
 out.append({'text':t,'tokens':tokens,'source':'massive-fresh-reviewed','weight':2.,'qualityReviewed':True,'massiveId':r['massiveId'],'attribution':r['attribution'],'licenseURL':r['licenseURL'],'scenarioId':r['scenarioId'],'sourceKind':r['sourceKind'],'sourceURL':r['sourceURL']})
assert len(out)==150
q=p/'train.jsonl';q.write_bytes(base.read_bytes()+''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in out).encode())
report={'rows':36071+len(out),'baseSha256':sha(base),'sha256':sha(q),'newRows':len(out),'fullReviewedRows':943,'newSource':'massive-fresh-reviewed','rawSelectionSha':sha(s/'selected-raw.jsonl'),'reviewSha':sha(s/'review-gold.jsonl'),'reserveSha':sha(s/'reserve-ids.jsonl'),'sourceLicense':'CC BY 4.0','notes':'New data disjoint from independent original train/dev/pseudo sources, hash-only reserves, includes attribution. No official data accessed. All newly appended rows reviewed by AI, not human gold.'}
(p/'summary.json').write_text(json.dumps(report,indent=2));print(report)
