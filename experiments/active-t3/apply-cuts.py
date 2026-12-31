"""Apply reviewed raw-run cuts to original weak train sentences only. Exact source identity required; no raw text export outside private training workspace."""
import hashlib,json,pathlib,collections,unicodedata
p=pathlib.Path(__file__).resolve().parent;root=p.parent;source=root/'s3/data/train.jsonl';review=json.load(open(p/'reviewed-cuts.json'));by=collections.defaultdict(list)
for r in review:by[r['sourceRowSha']].append(r)
out=root/'curated-t4/corrected-base-train.jsonl';seen=set();count=0;changed=0
with out.open('w') as f:
 for l in open(source):
  r=json.loads(l);key=hashlib.sha256(r['text'].encode()).hexdigest()
  if key not in by:f.write(l);continue
  # Convert stored UTF16 offsets to Python character index without modifying Unicode.
  t=r['text'];offsets={0:0};n=0
  for i,c in enumerate(t):n+=2 if ord(c)>0xffff else 1;offsets[n]=i+1
  cut={0};n=0
  for tok in r['tokens']:n+=len(tok.encode('utf-16-le'))//2;cut.add(n)
  for o in by[key]:
   assert r['source']==o['source'];a,b=o['runStart'],o['runEnd'];s=t[offsets[a]:offsets[b]];rk=hashlib.sha256(json.dumps([r['source'],t,a,b,s],ensure_ascii=False,separators=(',',':')).encode()).hexdigest();assert rk==o['runKey'];assert o['cuts'][-1]==b-a;cut={i for i in cut if not(a<i<b)}|{a,b}|{a+c for c in o['cuts']};seen.add(o['id']);count+=1
  cuts=sorted(cut);tok=[t[offsets[a]:offsets[b]] for a,b in zip(cuts,cuts[1:])];assert ''.join(tok)==t
  if tok!=r['tokens']:changed+=1
  r['tokens']=tok;r['source']='authored-t3-reviewed-weak';r['weight']=1.4;f.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n')
assert len(seen)==len(review)==count;print('reviewed runs',count,'changed whole rows',changed,'SHA',hashlib.sha256(out.read_bytes()).hexdigest())
