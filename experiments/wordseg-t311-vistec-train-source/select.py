import collections as C
import json, hashlib, pathlib, unicodedata as U, re
P=pathlib.Path('.'); R=P/'..'
REV='be9e16ac2dc94e2a4bdae562347cc8ecb38ae125'
TRAIN_ROOT='https://raw.githubusercontent.com/mrpeerat/OSKut/'+REV+'/VISTEC-TP-TH-2021/'
RAW=P/'train-raw-private.txt'; ANN=P/'train-annotated-private.txt'
SHA={'train-raw-private.txt':'f18c75578c5a0731b08aa0c87794f4395bcc1bf5681fde21976c3ac29a089361','train-annotated-private.txt':'397f85546eb0df84a9bc28328eea7c2ab6739a8e5e8466159406276cc7820481','SOURCE-README.md':'b92af8cce807e5c7638aa4419e0e4102821fe09a196d43ed136311bb2f66388f','SOURCE-LICENSE.md':'19ad05185c9db7aa00e21863472aa0be505d8a8b83b065a4597e85d3b7348ef4','source-preprocess.ipynb':'cd2c072a22cdfec7e8449ad88d3bb597d44dca0d5c56ab662ed2b2d73008b489'}
GIT={'train-raw-private.txt':'85faabcf6c5891596ea65e7b4d9bb7e67d197767','train-annotated-private.txt':'cc4def224adfe51cbe1ac8572b88817a09b61d6b','SOURCE-README.md':'9a387cf91826a3c62ba8a5d32cc418b2b6010cae','SOURCE-LICENSE.md':'e11b9cb83ead96cd65dd834f1d284a48a2a39726','source-preprocess.ipynb':'45b70be07c2af6172a3263cdcbe5ce35699680a7'}
def H(s): return hashlib.sha256(s.encode('utf8') if isinstance(s,str) else s).hexdigest()
for f,h in SHA.items():
 b=(P/f).read_bytes()
 assert H(b)==h
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==GIT[f]
assert 'CC-BY-SA 3.0' in (P/'SOURCE-README.md').read_text()
assert 'Attribution-ShareAlike 3.0 Unported' in (P/'SOURCE-LICENSE.md').read_text()
Rtext=RAW.read_text(encoding='utf8').splitlines()
Atext=ANN.read_text(encoding='utf8').splitlines()
assert len(Rtext)==len(Atext)==40000
tag=re.compile(r'<[^<>\n]+>')
# Source token labels reconstructed from original pipe segmentation and markup stripping, preserving surfaces.
decoded=[tag.sub('',s).split('|') for s in Atext]
assert all(''.join(a)==r for a,r in zip(decoded,Rtext))
def norm(s):return ''.join(c for c in U.normalize('NFC',s).casefold() if c.isalnum() or U.category(c).startswith('M'))
def grams(s): return {s[i:i+5] for i in range(len(s)-4)}
def load(p): return [json.loads(l) for l in p.read_text().splitlines() if l.strip()]
REF_FILES=[
 'rebuild/v13-private.jsonl',
 'T275-author-daily/author.private.jsonl','T275-author-tech/author.private.jsonl',
 'T288-author-daily/author.private.jsonl','T288-author-daily/candidate.private.jsonl','T288-author-daily/contrast-supplement.private.jsonl','T288-author-daily/quarantine.private.jsonl',
 'T288-author-technical/author.private.jsonl','T288-author-technical/quarantine.private.jsonl',
 'T293-context-data/author-map-private.jsonl',
 'T295-paired-author/author.private.jsonl','T295-targeted-pair-qa/map-private.jsonl',
 'T305-fresh-data/raw-private.jsonl','T305-fresh-data/journal-expanded-raw-private.jsonl','T305-fresh-data/wikibooks-raw-private.jsonl',
 'T309-aosp-local-consensus/raw-b0.jsonl','T309-aosp-local-consensus/raw-b1.jsonl'
]
refs=[];counts={}
for f in REF_FILES:
 p=R/f; a=[norm(x['text']) for x in load(p) if isinstance(x.get('text'),str)]
 counts[f]=len(a);refs.extend(a)
refs=list(dict.fromkeys(s for s in refs if s)); assert len(refs)>10000
class Index:
 def __init__(self,strings):
  self.s=[]; self.g=[]; self.ids=C.defaultdict(list);self.exact=set()
  for t in strings:self.add(t)
 def add(self,t):
  g=grams(t);j=len(self.s);self.s.append(t);self.g.append(len(g));self.exact.add(t)
  for x in g:self.ids[x].append(j)
 def overlap(self,t,g):
  if t in self.exact:return True
  hits=C.Counter(j for gram in g for j in self.ids.get(gram,()))
  for j,n in hits.items():
   u=self.s[j];ratio=min(len(t),len(u))/max(len(t),len(u))
   # By containment, all smaller lengths' grams are shared; exact criterion is retained even if multiplicities differ.
   if ratio>=.6 and n==min(len(g),self.g[j]) and (u in t or t in u):return True
   union=len(g)+self.g[j]-n
   if union and n/union>=.8:return True
   small=min(len(g),self.g[j])
   if ratio>=.6 and small and n/small>=.95:return True
  return False
idx=Index(refs);sel=Index([])
# Rank purely on training raw line + source revision; no annotations or scores.
strata=C.defaultdict(list);reject=C.Counter()
def sbin(n): return 'A-30-256' if n<=256 else 'B-257-264' if n<=264 else 'C-265-269' if n<=269 else 'D-270plus'
for i,t in enumerate(Rtext):
 s=norm(t);n=len(s)
 if n<30: reject['tooShort']+=1;continue
 if sum('\u0e00'<=x<='\u0e7f' for x in s)<.60*n:reject['thaiRatio']+=1;continue
 if re.search(r'[\x00-\x1f\u200b-\u200f\u202a-\u202e\ufeff]',t):reject['controlOrInvisible']+=1;continue
 if not t.strip():reject['blank']+=1;continue
 stratum=sbin(n);strata[stratum].append((H('T311-frozen:'+REV+':'+str(i)+':'+t),i,s))
rows=[];source_counts={};rank_stats={}
for k,group in sorted(strata.items()):
 group.sort();count=C.Counter();n=0
 for rank,i,s in group:
  if n>=400:break
  g=grams(s)
  if idx.overlap(s,g):count['priorTrainOrAuthoredNear']+=1;continue
  if sel.overlap(s,g):count['cohortNear']+=1;continue
  sel.add(s);rid=H('T311:train:'+REV+':'+str(i)+':'+Rtext[i])[:24]
  rows.append({'id':rid,'text':Rtext[i],'sourcePartition':'train','sourceRow0':i,'sourceFamily':f'vistec:{REV}:train:{i}','sourceRevision':REV,'stratum':k,'normalizedLength':len(s),'rawSha256':H(Rtext[i])})
  count['selected']+=1;n+=1
 source_counts[k]=len(group);rank_stats[k]=dict(count)
 assert n==400,(k,n)
assert len(rows)==1600 and len({r['sourceRow0']for r in rows})==1600 and len({r['rawSha256']for r in rows})==1600
# Private separation: raw-only file freezes before label output. Retain original source row strings/long tokens separately.
def write_jsonl(path,a): (P/path).write_text(''.join(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n'for x in a),encoding='utf8')
write_jsonl('cohort-raw-private.jsonl',rows)
frozen=H((P/'cohort-raw-private.jsonl').read_bytes())
(P/'cohort-freeze-private.sha256').write_text(frozen+'  cohort-raw-private.jsonl\n')
label_rows=[]
empty_tokens=0
for row in rows:
 i=row['sourceRow0'];toks=decoded[i];empty_tokens+=sum(t=='' for t in toks)
 tokens=[t for t in toks if t]
 assert ''.join(tokens)==row['text']
 label_rows.append({'id':row['id'],'sourceRow0':i,'sourcePartition':'train','text':row['text'],'longTokens':tokens,'sourceRole':'human original LST20-style segmentation, LONG proxy; no SHORT assumption','annotationRawSha256':H(Atext[i]),'sourceLicense':'CC-BY-SA-3.0'})
write_jsonl('cohort-long-private.jsonl',label_rows)
lengths=[r['normalizedLength']for r in rows]
source_manifest={'sourceRepo':'https://github.com/mrpeerat/OSKut','sourceRevision':REV,'sourceRoot':TRAIN_ROOT,'partition':'train','sourceTitle':'VISTEC-TP-TH-2021 (SCADS-21)','sourceCitation':'Limkonchotiwat et al., Handling Cross- and Out-of-Domain Samples in Thai Word Segmentation (Findings ACL-IJCNLP 2021), https://aclanthology.org/2021.findings-acl.86/','license':'CC BY-SA 3.0 Unported','licenseURL':'https://github.com/mrpeerat/OSKut/blob/'+REV+'/VISTEC-TP-TH-2021/LICENSE.md','datasetReadmeURL':'https://github.com/mrpeerat/OSKut/blob/'+REV+'/VISTEC-TP-TH-2021/README.md','files':{f:{'sha256':SHA[f],'gitBlob':GIT[f],'bytes':(P/f).stat().st_size}for f in SHA},'rawURL':TRAIN_ROOT+'train/VISTEC-TP-TH-2021_train_raw.txt','annotatedURL':TRAIN_ROOT+'train/VISTEC-TP-TH-2021_train_proprocessed.txt','sourcePreprocessing':'Primary source notebook splits raw & annotated lists independently with sklearn train_test_split(test_size=.2, random_state=42); exact same line alignment corroborated by 40000/40000 markup-strip pipe join verified. No combined CSV or test folder read/downloaded. No original tweet IDs provided in these TXT files; full train row is the document-source unit.'}
(P/'source-manifest.json').write_text(json.dumps(source_manifest,ensure_ascii=False,indent=2)+'\n')
aggregate={'scope':'Source TRAIN provenance only; no benchmark texts/scores read. Pending root sealed raw-only official overlap veto, not asserted disjoint yet.','rawTrainRows':len(Rtext),'annotatedTrainRows':len(Atext),'all40000Aligned':True,'rawPreselectionRejected':dict(reject),'eligibleByLength':source_counts,'selectedByLength':{k:v['selected']for k,v in rank_stats.items()},'selectionFilters':rank_stats,'rawTrainReferenceCounts':counts,'uniqueNormalizedReferenceTexts':len(refs),'selectedDocuments':len(rows),'distinctRawHashes':len({r['rawSha256']for r in rows}),'normalizedLengths':{'min':min(lengths),'max':max(lengths),'mean':sum(lengths)/len(lengths)},'sourceLongTokenRoundtrips':len(label_rows),'emptySourcePipeFragmentsDropped':empty_tokens,'sourceTokenCount':sum(len(x['longTokens'])for x in label_rows),'humanLongAnchorCountNonspaceTokens':sum(sum(1 for t in x['longTokens']if t.strip())for x in label_rows),'officialOverlapVeto':'pending, root only','artifactHashes':{f:H((P/f).read_bytes())for f in ['cohort-raw-private.jsonl','cohort-long-private.jsonl']}}
(P/'selection-aggregate.json').write_text(json.dumps(aggregate,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(aggregate,ensure_ascii=False,indent=2))
