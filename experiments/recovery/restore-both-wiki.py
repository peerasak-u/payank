"""Reconstruct both independently pinned Wiki source samples from official bulk parquet. Exact source SHA and document identities required."""
import pathlib,json,pyarrow.parquet as pq,random,re,hashlib
root=pathlib.Path(__file__).parent;D=root/'repo/experiments/wordseg-v4';v2=json.load(open(D/'source-v2/data/wiki-source.json'));v3=json.load(open(D/'source-v3/data/sources.json'))['wiki'];p2=v2['retrieved_offsets'];p3=v3['retrieved'];needed={i for o in p2+p3 for i in range(o,o+100)};rowsby={};base=0
for f in sorted((root/'wiki-parquet').glob('*.parquet')):
 p=pq.ParquetFile(f);print(f.name,p.metadata.num_rows,p.num_row_groups,flush=True);start=base
 for r in range(p.num_row_groups):
  n=p.metadata.row_group(r).num_rows;keys=sorted(i for i in needed if start<=i<start+n)
  if keys:
   t=p.read_row_group(r,columns=['id','url','text']);part=t.take([i-start for i in keys]).to_pylist();rowsby.update(zip(keys,part))
  start+=n
 base=start
assert set(rowsby)==needed,(len(rowsby),len(needed))
for mode,pages,expected,path in [(2,p2,v2,D/'source-v2/data/wiki.jsonl'),(3,p3,v3,D/'source-v3/data/wiki.jsonl')]:
 rows=[];docs=[];rng=random.Random(8117 if mode==2 else 2374);seen=set()
 for off in pages:
  for i in range(off,off+100):
   x=rowsby[i];sent=[]
   if mode==2:
    for line in re.split(r'[\r\n]+',x['text']):
     for s in re.split(r'(?<=[.!?])\s+|\s{2,}',line):
      s=s.strip()
      if 25<=len(s)<=180 and sum('ก'<=c<='๎' for c in s)/len(s)>.85:sent.append(s)
   else:
    for s in re.split(r'[\r\n]+|(?<=[.!?])\s+|\s{2,}',x['text']):
     s=s.strip()
     if 25<=len(s)<=200 and sum('ก'<=c<='๎' for c in s)/len(s)>.85:sent.append(s)
   rng.shuffle(sent)
   if sent:docs.append({'id':x['id'],'url':x['url'],'row_idx':i})
   for s in sent[:12 if mode==2 else 10]:
    if s in seen:continue
    seen.add(s);rows.append({'text':s,'doc':x['id']})
 rng.shuffle(rows);rows=rows[:30000 if mode==2 else 24000];raw=''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in rows).encode();h=hashlib.sha256(raw).hexdigest();print('V',mode,'sha',h,'rows',len(rows),'expected',expected['sha256'],flush=True);assert h==expected['sha256'] and docs==expected['documents'];path.write_bytes(raw)
print('PINNED WIKI V2 AND V3 EXACT RECOVERED',flush=True)
