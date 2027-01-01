import collections as C,json,re,unicodedata as U,statistics as S,os
P='../payank-t103-long-lexical-growth/clean-train-private.jsonl'
Q='quality-strict-train-private.jsonl'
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
import subprocess
a=read(P);b=read(Q)
legal=json.loads(subprocess.check_output(['node','legal-counts.mjs',Q]))
assert len(b)==len(legal)
for r,counts in zip(b,legal):r['_counts']=counts
base={}
for k,m,l in [('tokens','shortMaskPositions','short'),('longTokens','longMaskPositions','long')]:base[l]=collect(a,k,m)
norm=lambda s:re.sub(r'\s+','',s)
aset={r['text'] for r in a};an={norm(x) for x in aset}
def grams(t):return set(t[i:i+5] for i in range(len(t)-4))
aa=list(an);gg=[grams(x) for x in aa];inverted=C.defaultdict(list)
for i,g in enumerate(gg):
 for k in g:inverted[k].append(i)
def bestNear(x,index=inverted,ref=gg):
 g=grams(x)
 if not g:return 0
 h=C.Counter(i for k in g for i in index.get(k,()))
 return max((v/(len(g)+len(ref[i])-v) for i,v in h.items() if v>=.5*len(g) and v>=.5*len(ref[i])),default=0)
for r in b:r['_near']=bestNear(norm(r['text']))
def summary(rows):
 counts=[r['_counts'] for r in rows]
 n=sum(x[0] for x in counts);sm=sum(x[1] for x in counts);lm=sum(x[2] for x in counts)
 sstable=n-sm;lstable=n-lm
 out=dict(rows=len(rows),codepoints=sum(len(r['text']) for r in rows),legal=n,storedLegalMismatchRows=sum(x[5]!=x[0] for x in counts if x[5] is not None),storedLegalTotal=sum(x[5] for x in counts if x[5] is not None),shortMaskedLegal=sm,longMaskedLegal=lm,shortStableLegal=sstable,longStableLegal=lstable,shortMaskedAll=sum(x[3] for x in counts),longMaskedAll=sum(x[4] for x in counts),shortMaskRows=sum(bool(x[1]) for x in counts),longMaskRows=sum(bool(x[2]) for x in counts),reviewStatus=dict(C.Counter(r.get('reviewStatus','missing') for r in rows)),exactOverlap=sum(r['text'] in aset for r in rows),normalizedOverlap=sum(norm(r['text']) in an for r in rows),nearOverlap={str(t):sum(r['_near']>=t for r in rows) for t in [.5,.7,.8,.9]})
 for k,m,l,den in [('tokens','shortMaskPositions','short',sstable),('longTokens','longMaskPositions','long',lstable)]:
  c=collect(rows,k,m);rep=compare(base[l],c)
  # Existing helper calls v9/t98 keys historical; use only new cohort stats and types
  stats=rep.get('t98',rep.get('t99',rep.get('t92',rep.get('t88'))))
  # compare() generated t99; output rename all historical key labels.
  types={}
  for typ,rec in rep['types'].items():
   rnew=rec['stableNewVsAllPotential']
   types[typ]={'stableNewVsAllPriorPotential':rnew,'potentialNew':rec['potentialNew'],'stableNewVsPriorStable':rec['stableNewVsStable'],'stableOverlap':rec['stableOverlap'],'stableNovelPer1000LegalStable':round(1000*rnew/den,3) if den else None,'cohortStable':len(c[1][typ]),'cohortPotential':len(c[0][typ])}
  out[l]={'occurrences':c[2],'types':types}
 return out
arms=C.defaultdict(list)
for r in b:arms[r['arm']].append(r)
o={'scope':'v11 common own training vs strict T116 own training. Stable lexical units have no criterion-specific masked UTF-16 boundary at either endpoint or inside. Contexts stable only if every constituent is stable. Novelty absent even from prior potential. Legal-stable denominator recomputed using retained grammar, excludes legal criterion masks. Uncertain/rejected rows outside strict cohort not inspected or inferred.','commonRows':len(a),'strictRows':len(b),'arms':{},'sourceByArm':{},'lengthByArm':{},'crossArm':{}}
for name,rs in arms.items():
 o['arms'][name]=summary(rs)
 groups=C.defaultdict(list);lengthGroups=C.defaultdict(list)
 for r in rs:
  groups[r['source']].append(r)
  z=len(norm(r['text']));lengthGroups['<=40' if z<=40 else '41-80' if z<=80 else '81-120' if z<=120 else '121+'].append(r)
 o['sourceByArm'][name]={k:summary(v) for k,v in groups.items()}
 o['lengthByArm'][name]={k:summary(v) for k,v in lengthGroups.items()}
for name,rs in arms.items():
 other=[r for arm,rset in arms.items() if arm!=name for r in rset]
 rawOther={r['text'] for r in other};normOther={norm(x) for x in rawOther};gOther=[grams(x) for x in normOther];idx=C.defaultdict(list)
 for i,g in enumerate(gOther):
  for x in g:idx[x].append(i)
 o['crossArm'][name]={'exact':sum(r['text'] in rawOther for r in rs),'normalized':sum(norm(r['text']) in normOther for r in rs),'near':{str(t):sum(bestNear(norm(r['text']),idx,gOther)>=t for r in rs) for t in [.5,.7,.8,.9]}}
json.dump(o,open('coverage-aggregate.json','w'),ensure_ascii=False,indent=2)
