"""Independent lexicographic morphology enrichment.
Use only structured component arguments whose concatenation is exactly a Thai
headword; reject conflicts and illegal spelling cuts. No source example/gloss
text, official benchmark labels, predictions or scores. Word gold unchanged.
"""
import pathlib,json,re,collections,hashlib,sys,shutil
D=pathlib.Path(__file__).resolve().parent;W=pathlib.Path(sys.argv[1]);B=D.parent/'wordseg-v8/work';SRC=D/'../../../lex-source/en-th-wiktionary.jsonl'
SHA='a9afaf7191a4e2d9d976a893a58fb68039bce657784ca8af7cab48d35e0a2e66'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(SRC)==SHA
thai=re.compile(r'[\u0E01-\u0E3A\u0E40-\u0E4E]+')
mark=set('ัิีึืฺุู็่้๊๋์ํ๎');lead=set('เแโใไ')
def legal(w,i):return i in (0,len(w)) or (w[i] not in mark and w[i-1] not in lead)
morph=collections.defaultdict(set);types=collections.Counter()
for l in SRC.open():
 r=json.loads(l);w=r.get('word','')
 if r.get('lang_code')!='th' or r.get('pos') in ('name','proverb','phrase') or not thai.fullmatch(w):continue
 for t in r.get('etymology_templates',[]):
  n=t.get('name');a=t.get('args',{})
  if n not in {'com','compound','com+','af','affix','prefix','suffix','confix'} or a.get('1')!='th':continue
  ks=sorted(int(k) for k in a if k.isdigit() and int(k)>=2)
  if not 2<=len(ks)<=6 or ks!=list(range(2,2+len(ks))):continue
  parts=[a[str(k)].strip('-') for k in ks]
  if not all(thai.fullmatch(x) for x in parts) or ''.join(parts)!=w:continue
  edges=[0]
  for x in parts:edges.append(edges[-1]+len(x))
  if not all(legal(w,i) for i in edges):continue
  morph[w].add(tuple(edges));types[n]+=1
good={w:next(iter(p)) for w,p in morph.items() if len(p)==1}
(W/'data').mkdir(parents=True,exist_ok=True)
counts=collections.Counter();unique=set();annotated=0;chars=0;rows=0
inp=B/'data/train.jsonl';out=W/'data/train.jsonl'
with out.open('w') as f:
 for l in inp.open():
  r=json.loads(l);prior=list(r.get('morphRanges') or []);new=[];offset=0
  for t in r['tokens']:
   a=offset;b=a+len(t);offset=b
   if t not in good or any(a<z['end'] and z['start']<b for z in prior):continue
   edges=good[t]
   new.append({'start':a,'end':b,'boundaries':[a+e for e in edges]});unique.add(t);counts[r['source']]+=1;chars+=len(t)
  if new:
   annotated+=1;r['morphRanges']=sorted(prior+new,key=lambda z:z['start']);r.setdefault('morphWeight',0.8)
  assert ''.join(r['tokens'])==r['text']
  f.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n');rows+=1
shutil.copy2(B/'data/dev.jsonl',W/'data/dev.jsonl')
meta={'source':'English Wiktionary Thai entries via Kaikki/Wiktextract','sourceUrl':'https://kaikki.org/dictionary/Thai/kaikki.org-dictionary-Thai.jsonl','dumpDate':'2026-10-01','extractDate':'2026-10-30','sourceSha256':SHA,'license':'CC BY-SA 4.0; Wiktionary contributors, Tatu Ylonen/Wiktextract, LREC 2022','selection':'exact concatenating Thai component args in compound/affix templates; strip affix hyphens, reject conflicts and illegal cuts; do not include glosses or examples. Lexicographic etymology not identical to linguistic gold.','headwords':len(good),'conflictingHeadwords':len(morph)-len(good),'templateCounts':dict(types),'matchedDistinctWords':len(unique),'matchedSpansBySource':dict(counts),'annotatedRows':annotated,'addedMorphCharacters':chars,'trainRows':rows,'V8TrainSha256':sha(inp),'V8DevSha256':sha(B/'data/dev.jsonl'),'trainSha256':sha(out),'devSha256':sha(W/'data/dev.jsonl'),'wordLabelsChanged':False,'devChanged':False}
(W/'data/lineage.json').write_text(json.dumps(meta,indent=2))
print(json.dumps(meta,indent=2))
