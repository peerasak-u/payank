"""Recover pinned independent Wiki sample from publisher's bulk parquet rather than rows API. Verify exact manifest hash; no benchmark access."""
import pathlib,json,pyarrow.parquet as pq,random,re,hashlib
root=pathlib.Path(__file__).parent;D=root/'repo/experiments/wordseg-v4/source-v3/data';expected=json.load(open(D/'sources.json'))['wiki'];pages=expected['retrieved'];needed={i for o in pages for i in range(o,o+100)};rowsby={};base=0
for f in sorted((root/'wiki-parquet').glob('*.parquet')):
 p=pq.ParquetFile(f);print(f.name,p.metadata.num_rows,p.num_row_groups,flush=True);start=base
 for r in range(p.num_row_groups):
  n=p.metadata.row_group(r).num_rows;keys=sorted(i for i in needed if start<=i<start+n)
  if keys:
   t=p.read_row_group(r,columns=['id','url','text']);part=t.take([i-start for i in keys]).to_pylist();rowsby.update(zip(keys,part))
  start+=n
 base=start
assert set(rowsby)==needed,(len(rowsby),len(needed))
rows=[];doclist=[];rng=random.Random(2374);seen=set()
for off in pages:
 for i in range(off,off+100):
  x=rowsby[i];sent=[]
  for s in re.split(r'[\r\n]+|(?<=[.!?])\s+|\s{2,}',x['text']):
   s=s.strip()
   if 25<=len(s)<=200 and sum('ก'<=c<='๎' for c in s)/len(s)>.85:sent.append(s)
  rng.shuffle(sent)
  if sent:doclist.append({'id':x['id'],'url':x['url'],'row_idx':i})
  for s in sent[:10]:
   if s in seen:continue
   seen.add(s);rows.append({'text':s,'doc':x['id']})
rng.shuffle(rows);rows=rows[:24000];raw=''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in rows).encode();h=hashlib.sha256(raw).hexdigest();print('sha',h,'rows',len(rows),'expected',expected['sha256'],flush=True)
assert h==expected['sha256'] and doclist==expected['documents'],'Refuse changed independent corpus'
(D/'wiki.jsonl').write_bytes(raw);print('PINNED WIKI EXACT RECOVERED',flush=True)
