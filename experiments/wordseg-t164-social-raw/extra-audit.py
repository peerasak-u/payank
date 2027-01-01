"""Before first blind review, narrow raw candidate set against prior index-only maps. No labels or model output."""
import pathlib,json,hashlib,collections as C,re,unicodedata,os
P=pathlib.Path.cwd();W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','./payank-workdir'))
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s));G=lambda t:{t[i:i+5]for i in range(max(0,len(t)-4))};H=lambda t:hashlib.sha256(t.encode()).hexdigest()
f=P/'raw-map-private.json';m=json.loads(f.read_text());a=json.loads((P/'selection-aggregate.json').read_text());assert hashlib.sha256(f.read_bytes()).hexdigest()==a['mapSHA256'];assert not list(P.glob('review-*.jsonl'))
ids=list(m);ss=[norm(m[i]['text'])for i in ids];gg=list(map(G,ss));ix=C.defaultdict(list)
for i,g in enumerate(gg):
 for k in g:ix[k].append(i)
prior={}
for k in [58,59,72,77,88,98,116,143]:
 d=next(x for x in W.glob('payank-t'+str(k)+'-*')if x.is_dir()and(x/'raw-map-private.json').exists())
 for r in json.loads((d/'raw-map-private.json').read_text()).values():prior.setdefault(r['rowIndex'],set()).add(r.get('textSha256'))
src=R/'quality-t23-refine/train.jsonl';assert hashlib.sha256(src.read_bytes()).hexdigest()==json.loads((W/'payank-t163-raw-independence/aggregate.json').read_text())['sourceSHA256']
bad=set();nref=0
for i,l in enumerate(src.open()):
 if i not in prior:continue
 t=json.loads(l)['text'];assert prior[i]<=set([None,H(t)]);q=norm(t);h=G(q);nref+=1
 for j,n in C.Counter(j for k in h for j in ix.get(k,())if j not in bad).items():
  s=ss[j];g=gg[j];u=len(g|h);mn=min(len(g),len(h));mx=max(len(g),len(h))
  if s==q or(min(len(s),len(q))>=12 and(s in q or q in s))or(u and n/u>=.8)or(mn>=12 and n/mn>=.95 and mn/mx>=.6):bad.add(j)
assert nref==len(prior)
out={k:r for i,(k,r)in enumerate(m.items())if i not in bad};groups=[[]for _ in range(12)]
for i,(k,r)in enumerate(out.items()):groups[i%12].append({'reviewId':k,'text':r['text']})
f.write_text(json.dumps(out,ensure_ascii=False));held={k:{'text':r['text'],'family':r['family'],'partition':'held'}for k,r in out.items()if r['partition']=='held'}
p=P/'held-raw-map-private.json';p.write_text(json.dumps(held,ensure_ascii=False))
for i,g in enumerate(groups,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in g))
a['extraLegacyIndexed']=nref;a['extraLegacyExclusions']=len(bad);a['rows']=len(out);a['bySourcePart']={':'.join(k):v for k,v in C.Counter((r['source'],r['partition'])for r in out.values()).items()};a['batchSizes']=list(map(len,groups));a['mapSHA256']=hashlib.sha256(f.read_bytes()).hexdigest();a['heldMapSHA256']=hashlib.sha256(p.read_bytes()).hexdigest()
(P/'selection-aggregate.json').write_text(json.dumps(a,indent=2)+'\n');print('extra excluded',len(bad),'final',len(out),'held',len(held))
