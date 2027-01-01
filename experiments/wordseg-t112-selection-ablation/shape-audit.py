import json,re,unicodedata as U,collections as C,pathlib
P=pathlib.Path.cwd();W=P.parent
def norm(t):return re.sub(r'\s+','',U.normalize('NFC',t))
rare=set('ฆฌญฎฏฐฑฒณธภฬฤฦศษ');vowels=set('ะัาำิีึืุูเแโใไๅ')
def shape(c):
 if c in rare:return 'R'
 if 'ก'<=c<='ฮ':return 'C'
 if c in vowels:return 'V'
 if c in '่้๊๋':return 'T'
 if c in '็์ํฺ':return 'M'
 if '๐'<=c<='๙':return 'D'
 if c.isascii() and c.isdigit():return 'd'
 if c.isascii() and c.isalpha():return 'L'
 return 'X'
def features(t):
 t=norm(t);s=''.join(map(shape,t));f=set()
 for n in (3,4,5):f.update('shape:'+s[i:i+n] for i in range(len(s)-n+1)if any(c in s[i:i+n] for c in 'CVR'))
 for i,c in enumerate(t):
  if c in rare or c in '์็ํฺ' or (c=='ร' and t[i:i+2]=='รร'):
   f.add('mark:'+c)
   if i:f.add('left:'+t[i-1:i+1])
   if i+1<len(t):f.add('right:'+t[i:i+2])
 for i in range(len(s)-1):
  if s[i:i+2]in('CC','CR','RC','RR'):f.add('cluster:'+t[i:i+2])
 for c,name in [('L','latin'),('D','thai-digit'),('d','ascii-digit')]:
  if c in s:f.add('mixed:'+name)
 return f
def read(p):return list(map(json.loads,open(p)))
base=read(W/'payank-t75-clean-broad-growth/clean-train-private.jsonl');assert all(r['partition']=='train' for r in base)
bf=C.Counter()
for r in base:bf.update(features(r['text']))
out={'scope':'Training-only raw structure features exactly as T98 selection (no label/prediction use for feature counting), against common v5 base.','baseFeatures':len(bf),'arms':{}}
for arm in ['disagreement','rarity']:
 p={r['id']:r for r in read(P/(arm+'-pool-private.jsonl'))};rs=[p[r['id']]for r in json.loads((P/(arm+'-matched-meta-private.json')).read_text())]
 assert all(r['partition']=='train'for r in rs);ct=C.Counter()
 for r in rs:ct.update(features(r['text']))
 novel=set(ct)-set(bf)
 out['arms'][arm]={'rawStructuralTypes':len(ct),'novelRawStructuralTypes':len(novel),'novelByKind':dict(C.Counter(f.split(':')[0]for f in novel)),'baseRare<=3Docs':sum(bf[k]<=3 for k in ct),'thaiRareConsonantRows':sum(bool(rare.intersection(r['text']))for r in rs),'karanRows':sum('์'in r['text']for r in rs),'latinRows':sum(bool(re.search('[A-Za-z]',r['text']))for r in rs),'digitRows':sum(bool(re.search('[0-9๐-๙]',r['text']))for r in rs)}
(P/'shape-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
