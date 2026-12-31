"""Combine independently authored data with fixed base train; existing dev remains unchanged."""
import pathlib, json,hashlib,unicodedata,shutil
p=pathlib.Path(__file__).resolve().parent;root=p.parent;f=root/'s5/data';base=root/'s3/data'
norm=lambda x:''.join(unicodedata.normalize('NFKC',x).split()).casefold()
seen=set();n=0
for name in ['train','dev']:
 for l in open(base/(name+'.jsonl')):seen.add(norm(json.loads(l)['text']))
new=[];drop=0;diag=set(norm(json.loads(l)['text']) for l in open(p/'diagnostic.jsonl'))
for l in open(p/'train.jsonl'):
 r=json.loads(l);key=norm(r['text']);assert ''.join(r['tokens'])==r['text'];assert all(r['tokens'])
 if key in seen or key in diag:drop+=1;continue
 seen.add(key);new.append(r)
with open(f/'train.jsonl','wb') as out:
 out.write((base/'train.jsonl').read_bytes());out.write(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in new).encode())
shutil.copyfile(base/'dev.jsonl',f/'dev.jsonl')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
lineage={'baseTrainSha256':sha(base/'train.jsonl'),'baseDevSha256':sha(base/'dev.jsonl'),'authoredTrainSha256':sha(p/'train.jsonl'),'authoredDiagnosticSha256':sha(p/'diagnostic.jsonl'),'added':len(new),'removedDuplicate':drop,'trainSha256':sha(f/'train.jsonl'),'devSha256':sha(f/'dev.jsonl'),'notes':'Independent original teacher-authored synthetic weak annotations; no benchmark source, no official per-set tuning. Diagnostic family held out; original dev unchanged.'};(f/'lineage.json').write_text(json.dumps(lineage,indent=2));print(lineage)
