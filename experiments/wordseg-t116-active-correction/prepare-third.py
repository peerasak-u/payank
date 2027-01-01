"""Third independent review on short-disagreement training rows, and separate random accepted audit."""
import json,pathlib,collections,hashlib
P=pathlib.Path.cwd();rows=list(map(json.loads,(P/'dataset-final-private.jsonl').read_text().splitlines()));selected=[];random=[]
for r in rows:
 if r['shortMaskPositions']:selected.append(r)
 else:random.append(r)
selected.sort(key=lambda r:hashlib.sha256(('T116-third:'+r['textSha256']).encode()).hexdigest());mp={}
groups=collections.defaultdict(list)
for i,r in enumerate(selected):
 k=f'Q{i+1:04}';mp[k]=r['id'];groups[i%4+1].append({'reviewId':k,'text':r['text']})
for i,out in groups.items():(P/f'third-raw-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out))
random.sort(key=lambda r:hashlib.sha256(('T116-random-audit:'+r['textSha256']).encode()).hexdigest());rm={};out=[]
for i,r in enumerate(random[:150]):
 k=f'R{i+1:03}';rm[k]=r['id'];out.append({'reviewId':k,'text':r['text']})
(P/'third-map-private.json').write_text(json.dumps(mp));(P/'random-audit-map-private.json').write_text(json.dumps(rm));(P/'random-audit-raw.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in out));print({k:len(v)for k,v in groups.items()},'random',len(out))
