import json,pathlib,hashlib
P=pathlib.Path('.');rows=list(map(json.loads,(P/'dataset-final-private.jsonl').read_text().splitlines()));m=json.loads((P/'third-map-private.json').read_text());rm=json.loads((P/'random-audit-map-private.json').read_text());covered=set(m.values())|set(rm.values());extra=[r for r in rows if r['id'] not in covered and r['longMaskPositions'] and not r['shortMaskPositions']]
extra.sort(key=lambda r:hashlib.sha256(('T116-L:'+r['textSha256']).encode()).hexdigest());mp={};groups=[[],[],[]]
for i,r in enumerate(extra):
 k=f'L{i+1:04}';mp[k]=r['id'];groups[i%3].append({'reviewId':k,'text':r['text']})
for i,g in enumerate(groups,1):(P/f'long-third-raw-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in g))
(P/'long-third-map-private.json').write_text(json.dumps(mp));print('L-only remaining:',len(extra),'groups',[len(g)for g in groups])
