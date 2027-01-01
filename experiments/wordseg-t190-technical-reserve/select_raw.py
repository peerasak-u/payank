"""T190: independently authored Linux technical prose, raw evaluation reserve only."""
import collections as C,hashlib,json,pathlib,re,unicodedata,os,subprocess
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','/tmp/payank-next'))
S=P/'source-linuxbook-private'
REV='034bfc232cb4e02515b738566af364be47ff3e6d'
assert subprocess.check_output(['git','-C',str(S),'rev-parse','HEAD'],text=True).strip()==REV
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
G=lambda s:{s[i:i+5] for i in range(max(0,len(s)-4))}
def near(s,g,q,h,n):
 u=len(g)+len(h)-n;mn=min(len(g),len(h));mx=max(len(g),len(h))
 return s==q or(min(len(s),len(q))>=12 and(s in q or q in s))or(u and n/u>=.8)or(mn>=12 and n/mn>=.95 and mn/mx>=.6)
def eligible(t):
 return 30<=len(t)<=180 and len(re.findall('[ก-ฮ]',t))>=16 and len(re.findall('[ก-ฮ]',t))/len(norm(t))>=.32 and not re.search(r'[|\\<>\[\]{}*$%#`\x00-\x1f\x7f-\x9f]|https?://|\bwww\.|[\w.+-]+@[\w.-]+',t)
# Human author's recovered 2005 source, strictly decoded TIS-620. Omit all malformed X chapter and code/markup.
chapters=['introduction.tex','basic.tex','file.tex','coreutils.tex','applications.tex','debian.tex','install.tex']
raw=[];counts=C.Counter();familyCount=C.Counter()
for rel in chapters:
 fp=S/rel;txt=fp.read_bytes().decode('tis-620')
 chapter_title=re.search(r'^\\chapter\{([^}]+)\}',txt,re.M).group(1)
 section='chapter-intro';subsection='';skip=[]
 for line_no,l in enumerate(txt.splitlines(),1):
  if l.startswith('%'):continue
  m=re.match(r'^\\(chapter|section|subsection)\{',l)
  if m:
   if m[1] in ('chapter','section'):section=f'{m[1]}:{line_no}';subsection=''
   else:subsection=f'subsection:{line_no}'
   continue
  # Exclude code/table/figure/quote environments even where a line has no TeX syntax.
  bm=re.search(r'\\begin\{([^}]+)\}',l);em=re.search(r'\\end\{([^}]+)\}',l)
  if bm and bm[1] not in ('document','thwbr'):skip.append(bm[1])
  if em and em[1] in skip:
   skip=skip[:len(skip)-1-skip[::-1].index(em[1])]
   continue
  if skip or not l or l.startswith((' ','\t','-')) or re.match(r'^\d+\.\s',l):continue
  if re.search(r'[|\\<>\[\]{}*$%#`\x00-\x1f\x7f-\x9f]|https?://|\bwww\.|[\w.+-]+@[\w.-]+',l):continue
  # Keep contiguous exact natural sentence/clause excerpts, preferring existing punctuation ends if feasible.
  words=list(re.finditer(r'\S+',l));start=0
  while start<len(words):
   end=start
   while end+1<len(words) and words[end+1].end()-words[start].start()<=180:end+=1
   # Favor sentence-end punctuation when reasonably long, leaving enough residual text for context.
   sent=[j for j in range(start,end+1) if words[j].group().endswith(('.', '?','!')) and words[j].end()-words[start].start()>=65 and (j==len(words)-1 or words[-1].end()-words[j+1].start()>=30)]
   if sent:end=sent[-1]
   if end+1<len(words) and words[-1].end()-words[end+1].start()<30:
    while end>start and words[-1].end()-words[end].start()<50:end-=1
   a,b=words[start].start(),words[end].end();t=l[a:b]
   if eligible(t):
    family=f'{rel}:{section}:{subsection}'
    raw.append({'text':t,'document':rel,'title':'Poonlap’s Linux book','chapterTitle':chapter_title,'section':section,'subsection':subsection,'line':line_no,'start':a,'end':b,'source':'poonlap-original-th-linuxbook','license':'MIT','sourceURL':f'https://github.com/poonlap/linuxbook/blob/{REV}/{rel}#L{line_no}','historyURL':f'https://github.com/poonlap/linuxbook/commits/{REV}/{rel}','attribution':'Poonlap, original Thai Linux book, Copyright (c) 2019 poonlap; MIT License; source excerpt strictly decoded from TIS-620','partition':'reserve','family':family})
    counts[rel]+=1;familyCount[family]+=1
   start=end+1
print('candidate chapter counts',dict(counts),'families',len(familyCount),flush=True)
ss=[norm(r['text']) for r in raw];gs=list(map(G,ss));ix=C.defaultdict(list)
for i,g in enumerate(gs):
 for k in g:ix[k].append(i)
refs=C.Counter();bad={}
def scan(t,src):
 refs[src]+=1;q=norm(t);h=G(q)
 for i,n in C.Counter(i for k in h for i in ix.get(k,())if i not in bad).items():
  if near(ss[i],gs[i],q,h,n):bad[i]=src
def jsonl(p,src):
 for line in p.open():scan(json.loads(line)['text'],src)
def rawmap(p,src):
 for r in json.loads(p.read_text()).values():
  if 'text' in r:scan(r['text'],src)
jsonl(R/'quality-t23-refine/train.jsonl','legacy-train-all')
jsonl(R/'t18-repair-data/dev.jsonl','legacy-dev-raw')
jsonl(W/'payank-t121-active-growth/clean-train-private.jsonl','v13-train')
for d in ['payank-t54-own-teacher','payank-t55-mixed-teacher','payank-t56-real-teacher','payank-t57-numeric-structure','payank-t63-clean-expansion','payank-t67-targeted-clean','payank-t71-coverage-repair','payank-t84-context-diversity','payank-t92-contrast-coverage','payank-t99-long-lexical-coverage','payank-t109-name-context']:
 jsonl(W/d/'dataset-final-private.jsonl','historic-final')
 for p in (W/d).glob('raw-batch-*.jsonl'):jsonl(p,'historic-reviewed-raw')
 p=W/d/'raw-map-private.json'
 if p.exists():rawmap(p,'historic-raw-map')
for d in ['payank-t155-guideline-data','payank-t157-natural-train','payank-t164-social-raw']:
 rawmap(W/d/'raw-map-private.json','recent-raw')
 jsonl(W/d/'train-new-private.jsonl','recent-train')
p=W/'payank-t186-new-natural/raw-map-private.json';rawmap(p,'T186-full-raw-including-final-train')
regpath=W/'payank-validation-reserve-registry-private.json';reg=json.loads(regpath.read_text())
assert {'T143','T144','T155','T159','T164','T172','T177','T178','T187'} <= {r['id'].split('-')[0] for r in reg['reserves']}
for r in reg['reserves']:
 p=W/r['map'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256'];rawmap(p,'reserve-'+r['id'])
assert refs['reserve-T187']==9932
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 jsonl(R/'verification/benchmark/data'/f'{k}.jsonl','official-raw')
assert refs['official-raw']==40073
# Chapter round robin, 24 maximum/chapter; subsection <=4, section <=10; hash order fixed.
groups=C.defaultdict(list)
for i,r in enumerate(raw):
 if i not in bad:groups[r['document']].append(i)
for d,a in groups.items():a.sort(key=lambda i:H('T190-reserve-v1:'+d+':'+str(raw[i]['line'])+':'+str(raw[i]['start'])+':'+ss[i]))
picked=[];bydoc=C.Counter();byfamily=C.Counter();bysection=C.Counter()
for round_ in range(24):
 for d in sorted(groups,key=lambda d:H('T190-doc-order-v1:'+d)):
  while groups[d]:
   i=groups[d].pop(0);r=raw[i];f=r['family'];sec=(d,r['section'])
   if byfamily[f]>=4 or bysection[sec]>=10:continue
   if any(near(ss[i],gs[i],ss[j],gs[j],len(gs[i]&gs[j])) for j in picked):bad[i]='within-near';continue
   picked.append(i);bydoc[d]+=1;byfamily[f]+=1;bysection[sec]+=1;break
  if len(picked)>=144:break
 if len(picked)>=144:break
assert 120<=len(picked)<=160,(len(picked),dict(bydoc))
assert max(bydoc.values())<=24 and max(byfamily.values())<=4 and max(bysection.values())<=10
picked.sort(key=lambda i:H('T190-blind-v1:'+ss[i]))
mapping={};batches=[[] for _ in range(4)]
for k,i in enumerate(picked,1):
 r=raw[i];key=f'L{k:04d}'
 r['textSha256']=H(r['text']);mapping[key]=r;batches[(k-1)%4].append({'reviewId':key,'text':r['text']})
for i,g in enumerate(batches,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in g))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2)+'\n')
out={'scope':'Reserve-only raw evaluation candidates. No labels, held predictions, model selection or training access; prior raw fields only for exclusion. Exact unchanged prose excerpts from original human-authored 2002–2005 Thai Linux book (old technical terminology). No code examples.','source':{'repository':'https://github.com/poonlap/linuxbook','revision':REV,'masterLicenseRevision':'b9d1cddc74e2fb8e8e8d8ed637bcb691be813b8f','license':'MIT','licenseSHA256':hashlib.sha256((S/'LICENSE').read_bytes()).hexdigest(),'encoding':'TIS-620 strict decoding'},'referenceCounts':dict(refs),'registrySHA256':hashlib.sha256(regpath.read_bytes()).hexdigest(),'candidateRows':len(raw),'candidateByChapter':dict(counts),'candidateFamilies':len(familyCount),'exclusions':dict(C.Counter(bad.values())),'rows':len(picked),'chapterCount':len(bydoc),'maxPerChapter':max(bydoc.values()),'byChapter':dict(bydoc),'sectionCount':len(bysection),'subsectionFamilyCount':len(byfamily),'maxPerSection':max(bysection.values()),'maxPerSubsectionFamily':max(byfamily.values()),'latinRows':sum(bool(re.search('[A-Za-z]',raw[i]['text'])) for i in picked),'digitRows':sum(bool(re.search('[0-9๐-๙]',raw[i]['text'])) for i in picked),'lengthRange':[min(len(raw[i]['text'])for i in picked),max(len(raw[i]['text'])for i in picked)],'batchSizes':list(map(len,batches)),'mapSHA256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest(),'batchSHA256':[hashlib.sha256((P/f'raw-batch-{i}.jsonl').read_bytes()).hexdigest()for i in range(1,5)]}
(P/'selection-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
