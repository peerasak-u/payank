import collections as C,json,re,unicodedata as U,statistics as S,os
P='../payank-t101-diverse-growth/clean-train-private.jsonl'
Q='coverage-train-private.jsonl'
def read(path):
 rows=[json.loads(l) for l in open(path)]
 assert all(r['partition']=='train' for r in rows)
 return rows
def utf(s):return len(s.encode('utf-16-le'))//2
def shape(s):
 def cls(c):
  if c in 'กจฎฏดตบปอ':return 'M'
  if c in 'ขฉฐถผฝศษสห':return 'H'
  if 'ก'<=c<='ฮ':return 'L'
  if c in 'เแโใไ':return 'V'
  if c in 'ะาๅำ':return 'v'
  if c in 'ัิีึืฺุู':return 'm'
  if c in '่้๊๋':return 't'
  if c in '์็ํ':return 'd'
  if c.isnumeric():return 'N'
  if ('LATIN' in U.name(c,'')):return 'E'
  if c.isspace():return ' '
  return 'X'
 return ''.join(map(cls,s))
def kind(t):
 thai=any('ก'<=c<='๛' and not c.isdecimal() and U.category(c)[0] in 'LM' for c in t)
 latin=any('LATIN' in U.name(c,'') for c in t)
 num=any(c.isdecimal() for c in t)
 return 'thai' if thai and not (latin or num) else 'mixedThaiLatinNumeric' if thai and (latin or num) else 'latin+numeric' if latin and num else 'latin' if latin else 'numeric' if num else 'other'
def lex(t):return any(c.isalnum() or ('ก'<=c<='ฮ') for c in t)
def lengths(a):
 return dict(count=len(a),mean=round(S.mean(a),3) if a else 0, median=S.median(a) if a else 0,p90=sorted(a)[int(.9*(len(a)-1))] if a else 0,max=max(a,default=0),bins=dict(C.Counter('1' if x==1 else '2-3' if x<=3 else '4-6' if x<=6 else '7-10' if x<=10 else '11+' for x in a)))
def collect(rows,key,maskkey):
 sets={k:set() for k in ['token','longToken','longShape','pair','triple','shape','thaiShape','pairAcrossWhitespace','tripleAcrossWhitespace']}
 stable={k:set() for k in sets}
 lens=[];slens=[];kinds=C.Counter();stableKinds=C.Counter();rowKinds=C.Counter();maskedTokens=0;allCnt=0
 for r in rows:
  t=r[key];assert ''.join(t)==r['text'];mask=sorted(set(r.get(maskkey, r.get('maskPositions',[]) if key=='tokens' else [])))
  import bisect
  p=0;within=[];across=[];rk=set()
  for x in t:
   q=p+utf(x)
   # Whole token stable only if neither endpoint nor any interior position is masked.
   good=bisect.bisect_right(mask,q)==bisect.bisect_left(mask,p)
   p=q
   if x.isspace():within=[];continue
   if not lex(x):within=[];across=[];continue
   allCnt+=1;maskedTokens+=not good;k=kind(x);kinds[k]+=1;rk.add(k)
   a=shape(x);sets['token'].add(x);sets['shape'].add(a);lens.append(len(x))
   if k=='thai':sets['thaiShape'].add(a)
   if len(x)>=11:sets['longToken'].add(x);sets['longShape'].add(a)
   if good:
    stable['token'].add(x);stable['shape'].add(a);slens.append(len(x));stableKinds[k]+=1
    if k=='thai':stable['thaiShape'].add(a)
    if len(x)>=11:stable['longToken'].add(x);stable['longShape'].add(a)
   for window,names in [(within,('pair','triple')),(across,('pairAcrossWhitespace','tripleAcrossWhitespace'))]:
    window.append((x,good))
    if len(window)>3:window.pop(0)
    for size,name in [(2,names[0]),(3,names[1])]:
     if len(window)>=size:
      recent=window[-size:];v=tuple(a for a,_ in recent);sets[name].add(v)
      if all(g for _,g in recent):stable[name].add(v)
  rowKinds.update(rk)
 return sets,stable,dict(lengths=lengths(lens),stableLengths=lengths(slens),tokenOccurrences=allCnt,maskedPotentialTokenOccurrences=maskedTokens,tokenKindOccurrences=dict(kinds),stableTokenKindOccurrences=dict(stableKinds),rowsWithKind=dict(rowKinds))
def compare(x,y):
 a,sa,ad=x;b,sb,bd=y
 out={}
 for k in a:
  out[k]=dict(v10Potential=len(a[k]),v10Stable=len(sa[k]),t99Potential=len(b[k]),t99Stable=len(sb[k]),potentialNew=len(b[k]-a[k]),stableNewVsStable=len(sb[k]-sa[k]),stableNewVsAllPotential=len(sb[k]-a[k]),potentialOverlap=len(a[k]&b[k]),stableOverlap=len(sa[k]&sb[k]))
 return dict(v10=ad,t99=bd,types=out)
a=read(P);b=read(Q)
norm=lambda s:re.sub(r'\s+','',s)
aText=set(map(lambda r:r['text'],a));bText=set(map(lambda r:r['text'],b))
an=set(map(norm,aText));bn=set(map(norm,bText))
o=dict(scope='Own train only, stable = no criterion-specific masked UTF-16 boundary at either endpoint or inside token; pair/triple stable only if every participating lexical token stable. Lexical types include tokens with alphanumeric character; punctuation excluded; within-run contexts do not cross whitespace or punctuation; AcrossWhitespace allows crossing whitespace only. Shapes are coarse Thai consonant class, vowel position, tone/diacritic, Latin/digit categories; types are Unicode exact, no normalization.',rows=dict(v10=len(a),t99=len(b),v10Unique=len(aText),t99Unique=len(bText),exactOverlap=len(aText&bText),whitespaceNormalizedOverlap=len(an&bn)),short=compare(collect(a,'tokens','shortMaskPositions'),collect(b,'tokens','shortMaskPositions')),long=compare(collect(a,'longTokens','longMaskPositions'),collect(b,'longTokens','longMaskPositions')))
def maskinfo(rows):
 return {'S_rows':sum(bool(r.get('shortMaskPositions',r.get('maskPositions',[]))) for r in rows),'L_rows':sum(bool(r.get('longMaskPositions',[])) for r in rows),'S_positions':sum(len(set(r.get('shortMaskPositions',r.get('maskPositions',[])))) for r in rows),'L_positions':sum(len(set(r.get('longMaskPositions',[]))) for r in rows)}
o['masks']={'v10':maskinfo(a),'t99':maskinfo(b)}
o['cohortCoverage']={}
baseStableByKey={k:collect(a,k,m)[1] for k,m in [('tokens','shortMaskPositions'),('longTokens','longMaskPositions')]}
for field in ['category','source','domain','arm']:
 groups=C.defaultdict(list)
 for r in b:
  k=r.get(field,'missing')
  if isinstance(k,str):groups[k].append(r)
 # Only aggregate categories; do not expose arbitrary per-row strings.
 if len(groups)>30:continue
 o['cohortCoverage'][field]={}
 for name,rs in groups.items():
  if len(rs)<3:continue
  out={'rows':len(rs),'masks':maskinfo(rs)}
  for key,mkey,label in [('tokens','shortMaskPositions','S'),('longTokens','longMaskPositions','L')]:
   _,stable,stats=collect(rs,key,mkey)
   baseStable=baseStableByKey[key]
   out[label]={'newStableTokenTypesVsStable':len(stable['token']-baseStable['token']),'newStableShapesVsStable':len(stable['thaiShape']-baseStable['thaiShape']),'newStableLongTypesVsStable':len(stable['longToken']-baseStable['longToken']),'newStableLongShapesVsStable':len(stable['longShape']-baseStable['longShape']),'kindOccurrences':stats['stableTokenKindOccurrences'],'lengths':stats['stableLengths']}
  o['cohortCoverage'][field][name]=out
def grams(t):
 return set(t[i:i+5] for i in range(len(t)-4))
# Inverted index only exact normalized training strings; Jaccard >= .8 can
# be found by shared-gram candidates (no approximate retrieval).
aa=list(an);gg=[grams(x) for x in aa];index=C.defaultdict(list)
for i,g in enumerate(gg):
 for k in g:index[k].append(i)
similar=0;nearcounts=C.Counter()
for x in bn:
 g=grams(x)
 if not g:continue
 hits=C.Counter(i for k in g for i in index.get(k,()))
 best=max((v/(len(g)+len(gg[i])-v) for i,v in hits.items() if v>=.5*len(g) and v>=.5*len(gg[i])),default=0)
 for th in [.5,.7,.8,.9]:
  if best>=th:nearcounts[str(th)]+=1
o['rows']['normalizedChar5gramJaccardNearDuplicateT99Rows']={str(t):nearcounts[str(t)] for t in [.5,.7,.8,.9]}
o['rows']['nearDuplicateMethod']='Maximum cross-set normalized character 5-gram Jaccard, exact indexed scan for >=0.5; no paraphrase claims.'
with open('coverage-aggregate.json','w') as f:json.dump(o,f,ensure_ascii=False,indent=2)
print(json.dumps(o,ensure_ascii=False,indent=2))
