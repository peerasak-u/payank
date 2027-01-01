"""Active repair existing weak training labels, never evaluation rows. Matched random comparison by source/length."""
import pathlib,json,hashlib,collections,re,os,numpy as np
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));C=W/'payank-t26-cache';T=W/'payank-t55-mixed-teacher/packages/web-trim'
rows=list(map(json.loads,(R/'quality-t23-refine/train.jsonl').read_text().splitlines()));X=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);assert X[:,0].max()<len(rows)
raw=(T/'weights.bin').read_bytes();levels=np.frombuffer(raw,dtype='i1',count=4).astype(np.float32);pack=np.frombuffer(raw,dtype='u1',offset=4);ix=np.arange(1<<20,dtype=np.uint32);w=levels[(pack[ix>>2]>>((ix&3)*2))&3];cfg=json.loads((T/'result.json').read_text());bias=cfg['bias']-cfg['threshold'];scale=cfg['scale']
pos=np.zeros(len(rows),dtype=np.int64);err=np.zeros(len(rows),dtype=np.int64);dis=np.zeros(len(rows),dtype=np.float64)
for i in range(0,len(X),32768):
 z=X[i:i+32768];m=w[z[:,3:44]].sum(1)*scale+bias;ids=z[:,0];bad=(m>0)!=z[:,2].astype(bool)
 pos+=np.bincount(ids,minlength=len(rows));err+=np.bincount(ids,weights=bad,minlength=len(rows)).astype(np.int64);dis+=np.bincount(ids,weights=bad*(1+np.minimum(abs(m),3)),minlength=len(rows))
h=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',s)
quota={'wiki':180,'syntheticNER':60,'tatoeba':40,'talpco-weakword':20}
prior=json.loads((W/'payank-t58-label-repair/raw-map-private.json').read_text());excluded={v['rowIndex'] for v in prior.values()};seen=set();buckets=collections.defaultdict(list)
for i,r in enumerate(rows):
 if i in excluded or '|' in r['text'] or r['source'] not in quota or r.get('qualityReviewed') or not 20<=len(r['text'])<=105 or pos[i]<8:continue
 s=norm(r['text'])
 if s in seen:continue
 seen.add(s);length=len(r['text']);band=0 if length<=40 else 1 if length<=65 else 2
 buckets[(r['source'],band)].append(i)
def g(i):s=norm(rows[i]['text']);return {s[j:j+5]for j in range(len(s)-4)}
out=[];chosen=set();grams=[g(i) for i in excluded]
for source,n in quota.items():
 cells=[buckets[(source,k)]for k in range(3)];total=sum(map(len,cells));sizes=[round(n*len(a)/total)for a in cells];sizes[-1]+=n-sum(sizes)
 for k,nn in enumerate(sizes):
  a=cells[k]
  active=sorted(a,key=lambda i:(-dis[i]/np.sqrt(pos[i]),-err[i],h('T59-active:'+rows[i]['text'])))
  for arm,candidates in [('active',active),('random',sorted(a,key=lambda i:h('T59-random:'+rows[i]['text'])))]:
   count=0
   for i in candidates:
    if count>=nn*(3 if arm=='active'else 1):break
    if i in chosen or (arm=='active'and not err[i]):continue
    q=g(i)
    if any(len(q&x)/max(1,len(q|x))>.8 for x in grams):continue
    out.append({'rowIndex':i,'arm':arm,'source':source,'lengthBand':k,'legalPositions':int(pos[i]),'modelLabelDisagreement':int(err[i]),'textSha256':h(rows[i]['text'])})
    chosen.add(i);grams.append(q);count+=1
out.sort(key=lambda r:h('T59-shuffle:'+r['textSha256']));mapping={};arr=[]
for i,r in enumerate(out):
 k=f'Q{i+1:03}';mapping[k]=r;arr.append({'reviewId':k,'text':rows[r['rowIndex']]['text']})
for i in range(6):(P/f'raw-batch-{i+1}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in arr[i::6]))
(P/'raw-map-private.json').write_text(json.dumps(mapping,indent=2))
summary={'scope':'Only existing weak train rows. Active high T55-vs-original disagreement, length/source-matched random control (3:1 active allocation, prior T58 rows excluded). No evaluation rows or labels. Selection before independent blind annotation. Near duplicate reduction across selected rows.','rows':len(out),'groups':{}}
for arm in ['active','random']:
 a=[r for r in out if r['arm']==arm];summary['groups'][arm]={'rows':len(a),'sources':dict(collections.Counter(r['source']for r in a)),'legalPositions':sum(r['legalPositions']for r in a),'originalModelDisagreement':sum(r['modelLabelDisagreement']for r in a)}
(P/'selection-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary,indent=2))
