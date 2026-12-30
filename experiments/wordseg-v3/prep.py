import pathlib,json,re,bz2,hashlib,collections,random
D=pathlib.Path(__file__).parent/'data'
def rd(n):return [json.loads(x) for x in (D/(n+'.jsonl')).read_text().splitlines()]
rows=[];dev=[];seen=set()
def splitkey(s):return int(hashlib.sha256(s.encode()).hexdigest()[:8],16)%17==0
def use(src,text,tokens=None,doc=None):
 text=text.strip() if tokens is None else text
 if not text or text in seen or not 8<=len(text)<=400:return
 if sum('ก'<=c<='๎' for c in text)/len(text)<.60:return
 if re.search(r'\d{7,}|[\w.+-]+@[\w.-]+\.[a-zA-Z]+',text):return
 if tokens and (not all(isinstance(t,str) and t for t in tokens) or ''.join(tokens)!=text):return
 seen.add(text);r={'source':src,'text':text}
 if tokens:r['tokens']=tokens
 (dev if splitkey(src+'|'+str(doc if doc is not None else text)) else rows).append(r)
for r in rd('openner'):
 t=r.get('tokens');tags=r.get('tags')
 if not isinstance(t,list) or not t or not all(isinstance(x,str) for x in t):continue
 # discard contact and id targets; no raw source text published.
 if tags and any(any(k in str(x).upper() for k in ['PHONE','EMAIL','ACCOUNT','ID-CARD']) for x in tags):continue
 use('syntheticNER',''.join(t),t,r['id'])
for line in bz2.open(D/'tatoeba.tsv.bz2','rt'):
 parts=line.rstrip('\n').split('\t',2)
 if len(parts)==3 and parts[1]=='tha':use('tatoeba',parts[2],None,parts[0])
for r in rd('wiki'):use('wiki',r['text'],None,r['doc'])
# Different source weights. Keep the unlabelled corpora as separate teacher experiments.
rng=random.Random(11902);out=[];dv=[]
for src in sorted({r['source'] for r in rows}):
 a=[r for r in rows if r['source']==src];b=[r for r in dev if r['source']==src];rng.shuffle(a);rng.shuffle(b)
 out+=a[:{'wiki':12000,'tatoeba':4500,'syntheticNER':9500}[src]]
 dv+=b[:180]
for n,target in [('authored-train',out),('authored-dev',dv)]:
 for r in rd(n):
  if r['text'] in seen:continue
  target.append({**r,'source':'authored'})
tr={r['text'] for r in out};dv=[r for r in dv if r['text'] not in tr]
for n,a in [('train-raw',out),('dev-raw',dv)]:
 p=D/(n+'.jsonl');p.write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in a))
 print(n,len(a),sum(len(r['text']) for r in a),dict(collections.Counter(r['source'] for r in a)),hashlib.sha256(p.read_bytes()).hexdigest())
