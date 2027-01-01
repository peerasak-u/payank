"""T186 raw-only fresh licensed human-edited technical prose. No model or segmentation fields used."""
import collections as C,hashlib,json,pathlib,re,unicodedata,os,subprocess
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','/tmp/payank-next'))
S=P/'source-react-th-private'
REV='fb1bfee2b2333e06a9fb4f2de92ee590f462eeef'
assert subprocess.check_output(['git','-C',str(S),'rev-parse','HEAD'],text=True).strip()==REV
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
G=lambda s:{s[i:i+5] for i in range(max(0,len(s)-4))}
def near(s,g,q,h,n):
 u=len(g)+len(h)-n;mn=min(len(g),len(h));mx=max(len(g),len(h))
 return s==q or(min(len(s),len(q))>=12 and(s in q or q in s))or(u and n/u>=.8)or(mn>=12 and n/mn>=.95 and mn/mx>=.6)
def eligible(t):
 return 25<=len(t)<=180 and len(re.findall('[ก-ฮ]',t))>=12 and len(re.findall('[ก-ฮ]',t))/len(norm(t))>=.25 and not re.search(r'[|\\<>\[\]{}*#`]|https?://|\bwww\.|@\w+',t)
# Preserve exact plain substrings from original Markdown, skipping fenced code, YAML, quotes, images, lists and markup.
# Candidate units are contiguous unmodified text spanning natural whitespace-delimited clauses, never merged across source lines.
raw=[];counts=C.Counter()
for fp in sorted((S/'content').rglob('*.md')):
 rel=fp.relative_to(S).as_posix()
 title_match=re.search(r'^title:\s*(.+)$',fp.read_text(),re.M);title=title_match.group(1) if title_match else rel
 if not rel.startswith(('content/docs/','content/tutorial/','content/home/')):continue
 fenced=False;front=False
 for line_no,l in enumerate(fp.read_text().splitlines(),1):
  if line_no==1 and l=='---':front=True;continue
  if front:
   if l=='---':front=False
   continue
  if l.lstrip().startswith(('~~~','```')):fenced=not fenced;continue
  if fenced or not l or l.startswith((' ','\t','#','>','-','*','!','<')) or re.match(r'^\d+\.\s',l):continue
  # Exclude any line with Markdown/code syntax. Plain English terms, quoted names and numbers remain.
  if re.search(r'[|\\<>\[\]{}*#`]|https?://|\bwww\.|@\w+',l):continue
  words=list(re.finditer(r'\S+',l));start=0
  while start<len(words):
   end=start
   while end+1<len(words) and words[end+1].end()-words[start].start()<=180:end+=1
   # If remainder is very short, avoid a trailing fragment when a preceding clause could move to it.
   if end+1<len(words) and words[-1].end()-words[end+1].start()<25:
    while end>start and words[-1].end()-words[end].start()<45:end-=1
   a,b=words[start].start(),words[end].end();t=l[a:b]
   if eligible(t):
    assert t==l[a:b]
    raw.append({'text':t,'document':rel,'line':line_no,'start':a,'end':b,'source':'reactjs-th-human-docs','license':'CC-BY-4.0','sourceURL':f'https://github.com/reactjs/th.reactjs.org/blob/{REV}/{rel}#L{line_no}','title':title,'historyURL':f'https://github.com/reactjs/th.reactjs.org/commits/{REV}/{rel}','attribution':'React documentation contributors and Thai translation contributors; credit source file title, pinned source and history URLs; CC BY 4.0; extracted contiguous excerpts without wording changes','partition':'train','family':rel})
    counts[rel]+=1
   start=end+1
print('candidate source documents',len(counts),'rows',len(raw))
# Gate indexes candidate-only and scans all prior reference text fields solely to reject overlaps.
ss=[norm(r['text']) for r in raw];gs=list(map(G,ss));ix=C.defaultdict(list)
for i,g in enumerate(gs):
 for k in g:ix[k].append(i)
refs=C.Counter();bad={}
def scan(t,src):
 refs[src]+=1;q=norm(t);h=G(q)
 for i,n in C.Counter(i for k in h for i in ix.get(k,())if i not in bad).items():
  if near(ss[i],gs[i],q,h,n):bad[i]=src
def jsonl(p,src):
 for line in p.open():
  t=json.loads(line)['text'];scan(t,src)
def rawmap(p,src):
 for r in json.loads(p.read_text()).values():
  if 'text' in r:scan(r['text'],src)
# Complete raw source pool from earlier T23 experiment (not simply the selected train rows).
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
regpath=W/'payank-validation-reserve-registry-private.json';reg=json.loads(regpath.read_text())
assert {'T143','T144','T155','T159','T164','T172','T177','T178'} <= {r['id'].split('-')[0] for r in reg['reserves']}
for r in reg['reserves']:
 p=W/r['map'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256'];rawmap(p,'reserve-'+r['id'])
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 jsonl(R/'verification/benchmark/data'/f'{k}.jsonl','official-raw')
assert refs['official-raw']==40073
# Equalize documents, then hash-order inside each. Max 10 per document; round robin ensures broad provenance.
groups=C.defaultdict(list)
for i,r in enumerate(raw):
 if i not in bad:groups[r['document']].append(i)
for d,a in groups.items():a.sort(key=lambda i:H('T186-raw-v1:'+d+':'+str(raw[i]['line'])+':'+str(raw[i]['start'])+':'+ss[i]))
picked=[];bydoc=C.Counter()
for round_ in range(10):
 for d in sorted(groups,key=lambda d:H('T186-doc-v1:'+d)):
  while groups[d]:
   i=groups[d].pop(0)
   if any(near(ss[i],gs[i],ss[j],gs[j],len(gs[i]&gs[j])) for j in picked):bad[i]='within-near';continue
   picked.append(i);bydoc[d]+=1;break
  if len(picked)>=120:break
 if len(picked)>=120:break
assert len(picked)>=100,(len(picked),counts)
assert max(bydoc.values())<=10
picked.sort(key=lambda i:H('T186-blind-v1:'+ss[i]))
mapping={};batches=[[] for _ in range(4)]
for k,i in enumerate(picked,1):
 r=raw[i];key=f'R{k:04d}'
 r['textSha256']=H(r['text']);mapping[key]=r;batches[(k-1)%4].append({'reviewId':key,'text':r['text']})
for i,g in enumerate(batches,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in g))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2)+'\n')
out={'scope':'Raw-only train candidates, no training, labels, held predictions or performance-informed selection. Registry and official text fields used only as exclusion references. Contiguous unmodified plain source substrings, no generated texts.','source':{'repository':'https://github.com/reactjs/th.reactjs.org','revision':REV,'license':'CC BY 4.0','licenseURL':'https://creativecommons.org/licenses/by/4.0/','licenseSHA256':hashlib.sha256((S/'LICENSE-DOCS.md').read_bytes()).hexdigest(),'primaryDocumentation':'https://legacy.reactjs.org/languages'},'referenceCounts':dict(refs),'registrySHA256':hashlib.sha256(regpath.read_bytes()).hexdigest(),'candidateRows':len(raw),'sourceDocuments':len(counts),'exclusions':dict(C.Counter(bad.values())),'rows':len(picked),'documentCount':len(bydoc),'maxPerDocument':max(bydoc.values()),'byDocument':dict(bydoc),'latinRows':sum(bool(re.search('[A-Za-z]',raw[i]['text'])) for i in picked),'digitRows':sum(bool(re.search('[0-9๐-๙]',raw[i]['text'])) for i in picked),'batchSizes':list(map(len,batches)),'mapSHA256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest()}
(P/'selection-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
