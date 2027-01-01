"""Wiki raw teacher audit prioritizes likely weak-label errors and model disagreement, never exposes labels to annotators."""
import pathlib,json,hashlib,collections,re,os,numpy as np
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));X=np.memmap(W/'payank-t26-cache/train.u32',dtype='<u4',mode='r').reshape(-1,84);rows=list(map(json.loads,(R/'quality-t23-refine/train.jsonl').read_text().splitlines()))
prior=set()
for d in ['payank-t58-label-repair','payank-t59-scaled-repair','payank-t72-broad-reannotation']:prior.update(v['rowIndex']for v in json.loads((W/d/'raw-map-private.json').read_text()).values())
norm=lambda s:re.sub(r'\s+','',s);seen={norm(r['text'])for r in map(json.loads,(W/'payank-t75-clean-broad-growth/clean-train-private.jsonl').read_text().splitlines())}
def model(d,bits):
 cfg=json.loads((d/'result.json').read_text());raw=(d/'weights.bin').read_bytes();levels=np.frombuffer(raw,dtype='i1',count=4).astype(np.float32);pack=np.frombuffer(raw,dtype='u1',offset=4);ix=np.arange(1<<bits,dtype=np.uint32);w=levels[(pack[ix>>2]>>((ix&3)*2))&3];return w,cfg['scale'],cfg['bias']-cfg['threshold'],(1<<bits)-1
a=model(W/'payank-t57-numeric-structure/packages/file-combo',20);b=model(W/'payank-t74-clean-coverage-distill/final/clean-b18-mix-ep0',18)
n=len(rows);pos=np.zeros(n,np.int64);cons=np.zeros(n,np.int64);diff=np.zeros(n,np.int64);cs=np.zeros(n);ds=np.zeros(n)
for i in range(0,len(X),32768):
 z=X[i:i+32768];f=z[:,3:44];ids=z[:,0];old=z[:,2]>0;v=a[0][f&a[3]].sum(1)*a[1]+a[2];u=b[0][f&b[3]].sum(1)*b[1]+b[2];p=v>0;q=u>0
 e=(p==q)&(p!=old);d=p!=q;pos+=np.bincount(ids,minlength=n);cons+=np.bincount(ids,weights=e,minlength=n).astype(np.int64);diff+=np.bincount(ids,weights=d,minlength=n).astype(np.int64);cs+=np.bincount(ids,weights=e*(1+np.minimum(np.minimum(abs(v),abs(u)),3)),minlength=n);ds+=np.bincount(ids,weights=d*(1+np.minimum(abs(v-u),3)),minlength=n)
buckets=collections.defaultdict(list)
for i,r in enumerate(rows):
 if i in prior or r['source']!='wiki' or r.get('qualityReviewed')or not 35<=len(r['text'])<=155 or '|' in r['text']or pos[i]<10:continue
 s=norm(r['text'])
 if s in seen:continue
 seen.add(s);buckets[0 if len(r['text'])<=75 else 1].append(i)
h=lambda s:hashlib.sha256(s.encode()).hexdigest()
out=[];chosen=set();grams=[]
for band in [0,1]:
 pool=buckets[band]
 opts=[('both_vs_old',400,sorted(pool,key=lambda i:(-cs[i]/np.sqrt(pos[i]),h('T77-cons:'+rows[i]['text'])))),('model_disagree',250,sorted(pool,key=lambda i:(-ds[i]/np.sqrt(pos[i]),h('T77-diff:'+rows[i]['text'])))),('random',100,sorted(pool,key=lambda i:h('T77-random:'+rows[i]['text'])))]
 for name,n,ids in opts:
  count=0
  for i in ids:
   if count>=n:break
   if i in chosen or name=='both_vs_old'and not cons[i] or name=='model_disagree'and not diff[i]:continue
   s=norm(rows[i]['text']);g={s[j:j+5]for j in range(len(s)-4)}
   if any(len(g&v)/max(1,len(g|v))>.8 for v in grams):continue
   grams.append(g);chosen.add(i);out.append({'rowIndex':i,'source':'wiki','arm':name,'lengthBand':band,'positions':int(pos[i]),'bothDisagreeOld':int(cons[i]),'modelDisagreement':int(diff[i]),'textSha256':h(rows[i]['text'])});count+=1
out.sort(key=lambda r:h('T77-order:'+r['textSha256']));mp={};raw=[]
for i,r in enumerate(out):
 k=f'W{i+1:04}';mp[k]=r;raw.append({'reviewId':k,'text':rows[r['rowIndex']]['text']})
for i in range(6):(P/f'raw-batch-{i+1}.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n'for x in raw[i::6]))
(P/'raw-map-private.json').write_text(json.dumps(mp));summary={'scope':'Only legacy Wiki raw training. Select by independent T57/T74 clean-model agreement against old labels, model disagreement, and matched random. All labels blind own teacher later. Prior reannotated rows and current clean exact strings excluded. No official labels used.','rows':len(raw),'by_arm':{k:{'rows':len(a),'positions':sum(r['positions']for r in a),'bothDisagreeOld':sum(r['bothDisagreeOld']for r in a),'modelDisagreement':sum(r['modelDisagreement']for r in a)}for k in ['both_vs_old','model_disagree','random']for a in [[r for r in out if r['arm']==k]]},'chars':sum(len(x['text'])for x in raw)}
(P/'selection-aggregate.json').write_text(json.dumps(summary,indent=2)+'\n');print(summary)
