"""Append fresh independently blind-reviewed Tatoeba train sentences. Private licensed raw corpus."""
import json,pathlib,hashlib,unicodedata,collections
p=pathlib.Path('quality-t13-fresh');s=pathlib.Path('arena-corpus-new/tatoeba')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
base=pathlib.Path('quality-t12/train.jsonl');assert sha(base)=='8b1d4a13d69c6d6037c4ac7d74d5b315730f565f48184febd683fd7281ee7a95'
assert sha(s/'selected-raw.jsonl')=='728ed2f1469482328829ba945d24a78de33e39d6b1cfc4c6ddc7bcae9617d248'
assert sha(s/'review-gold.jsonl')=='7dbd92a6900788ce1e862c6ffcf82cf3dab94af7ba87f3d22553ce996d87439e'
assert sha(s/'reserve-ids.jsonl')=='593b53a2fe6ae9f84d833d38071f4bd949371fd2b8686707b72d7d813929e4fd'
raw={str(r['tatoebaId']):r for r in map(json.loads,(s/'selected-raw.jsonl').open())};assert len(raw)==1085
res=[]
for x in map(json.loads,(s/'reserve-ids.jsonl').open()):
 if isinstance(x,list):res.append(str(x[0]))
 elif isinstance(x,dict):res.append(str(x['tatoebaId']))
 else:res.append(str(x))
assert len(set(res))==25
norm=lambda t:''.join(c for c in unicodedata.normalize('NFC',t) if not c.isspace());seen={norm(r['text']) for r in map(json.loads,base.open())}
for f in ['s3/data/train.jsonl','s3/data/dev.jsonl','arena-distill/pseudo-new/pseudo-texts.jsonl']:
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
 out.append({'text':t,'tokens':tokens,'source':'tatoeba-fresh-reviewed','weight':2.,'qualityReviewed':True,'tatoebaId':r['tatoebaId'],'attribution':r['attribution'],'licenseURL':r['licenseURL'],'baseId':r['baseId'],'sourceKind':r['sourceKind'],'sourceURL':r['sourceURL']})
assert len(out)==160
q=p/'train.jsonl';q.write_bytes(base.read_bytes()+''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in out).encode())
report={'rows':35911+len(out),'baseSha256':sha(base),'sha256':sha(q),'newRows':len(out),'fullReviewedRows':793,'newSource':'tatoeba-fresh-reviewed','rawSelectionSha':sha(s/'selected-raw.jsonl'),'reviewSha':sha(s/'review-gold.jsonl'),'reserveSha':sha(s/'reserve-ids.jsonl'),'sourceLicense':'CC BY 2.0 FR','notes':'New data disjoint from independent original train/dev/pseudo sources, hash-only reserves, includes attribution. No official data accessed. All newly appended rows reviewed by AI, not human gold.'}
(p/'summary.json').write_text(json.dumps(report,indent=2));print(report)
