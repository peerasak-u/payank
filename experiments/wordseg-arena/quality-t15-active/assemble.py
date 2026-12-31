"""Active-learning fresh dialogue gold, privately attributed. No prior training data edits."""
import json,pathlib,hashlib,unicodedata
p=pathlib.Path('quality-t15-active');base=pathlib.Path('quality-t14-fresh/train.jsonl');v=pathlib.Path('arena-corpus-new/dialogue-active/review-gold.jsonl');raw=pathlib.Path('arena-distill/pseudo-dialogue-combined/pseudo-texts.jsonl')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(base)=='224c0c0d22d7815ea11da684901ace719a3cd420a678bf7e91725e09c3b40a90'
assert sha(v)=='a030c89a40e806041ab5c4d87f4b1049a126b48b8e08748abf7a956e5c1bee13'
assert sha(raw)=='36040c583953228d7473770a65bc15f73366a4ca9a3cff3ebba4566b05b8fcd6'
rows=list(map(json.loads,raw.open()));lookup={}
for r in rows:
 id=str(r.get('tatoebaId',r.get('massiveId')));lookup[(r['source'],id)]=r
 assert r['source'] in ['pseudo-tatoeba-fresh','pseudo-massive-fresh']
assert len(lookup)==1863
norm=lambda t:''.join(c for c in unicodedata.normalize('NFC',t) if not c.isspace());seen={norm(r['text']) for r in map(json.loads,base.open())}
thai=lambda c:'\u0e01'<=c<='\u0e3a' or '\u0e40'<=c<='\u0e4e'
out=[];used=set()
for source,id,h,c in map(json.loads,v.open()):
 k=(source,str(id));assert k in lookup and k not in used,k;used.add(k);r=lookup[k];t=r['text'];assert hashlib.sha256(t.encode()).hexdigest()==h and norm(t) not in seen;seen.add(norm(t))
 o={0:0};a=0
 for j,ch in enumerate(t):a+=len(ch.encode('utf-16-le'))//2;o[a]=j+1
 assert c==sorted(set(c)) and all(x in o and 0<x<a for x in c)
 for x in c:
  j=o[x];assert not(thai(t[j-1]) and thai(t[j]) and (t[j] in 'ัิีึืฺุู็่้๊๋์ํ๎' or t[j-1] in 'เแโใไ'))
 pts=[0]+c+[a];tokens=[t[o[x]:o[y]] for x,y in zip(pts,pts[1:])];assert ''.join(tokens)==t
 r=r.copy();r['source']='tatoeba-fresh-reviewed' if 'tatoebaId'in r else 'massive-fresh-reviewed';r.update(tokens=tokens,weight=2.,qualityReviewed=True);out.append(r)
assert len(out)==150
q=p/'train.jsonl';q.write_bytes(base.read_bytes()+''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in out).encode())
report={'rows':36221+len(out),'baseSha256':sha(base),'sha256':sha(q),'newRows':len(out),'fullReviewedRows':1093,'reviewSha':sha(v),'parentPseudoSourceSha':sha(raw),'notes':'Newly reviewed 150 dialogue pseudo rows promoted to hard gold. Remove their source/IDs from pseudo treatment in any T15 train. No official or reserve data.'}
(p/'summary.json').write_text(json.dumps(report,indent=2));print(report)
