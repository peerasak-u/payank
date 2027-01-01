"""T194 everyday service dialog train-only human-translated raw candidates. No labels/models."""
import collections as C,hashlib,json,pathlib,re,unicodedata,os,csv,zipfile
P=pathlib.Path(__file__).resolve().parent;W=P.parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR','/tmp/payank-next'))
REV='d92cb6af3005f1dc09c39e75e7daf4a04905e00b'
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
G=lambda s:{s[i:i+5] for i in range(max(0,len(s)-4))}
def near(s,g,q,h,n):
 u=len(g)+len(h)-n;mn=min(len(g),len(h));mx=max(len(g),len(h))
 return s==q or(min(len(s),len(q))>=12 and(s in q or q in s))or(u and n/u>=.8)or(mn>=12 and n/mn>=.95 and mn/mx>=.6)
# Original Taskmaster-1 written crowdsourced self-dialogs. Match unique exact English text in both sources;
# original train IDs only; do not inspect/recover ontology/semantic annotation fields.
sf=P/'taskmaster-self-private.json';tf=P/'taskmaster-train-ids-private.csv';cf=P/'task_master_1-private.csv'
orig=json.loads(sf.read_text());ids={r[0] for r in csv.reader(tf.open())if r and r[0]}
assert len(orig)==7708 and len(ids)==6168 and sum(d['conversation_id'] in ids for d in orig)==6168
ec=C.Counter(u['text'] for d in orig for u in d['utterances'])
lookup={u['text']:(d['conversation_id'],d['instruction_id'],u['index'],u['speaker'])for d in orig if d['conversation_id']in ids for u in d['utterances']if ec[u['text']]==1}
# Extract taskmaster CSV only from official licensed SCB release, never other mixed/synthetic source components.
with zipfile.ZipFile(P/'scb-release-private.zip')as z:
 assert hashlib.sha256(z.read('scb-mt-en-th-2020/task_master_1.csv')).hexdigest()==hashlib.sha256(cf.read_bytes()).hexdigest()
allrows=list(csv.DictReader(cf.open()));assert len(allrows)==222733
scbc=C.Counter(r['en_text'] for r in allrows)
def eligible(t):
 return 15<=len(t)<=160 and len(re.findall('[ก-ฮ]',t))>=6 and len(re.findall('[ก-ฮ]',t))/len(norm(t))>=.25 and not re.search(r'[|\n\r\t\x00-\x1f\x7f-\x9f]|https?://|\bwww\.|[\w.+-]+@[\w.-]+|(?:\d[\s().-]*){7,}',t) and not re.search(r'(?i)x{3,}|\*{3,}|#{3,}|<unk>|[ก-๙] [a-z]{1,2}\.$',t) and t==t.strip()
sourcegroups=C.defaultdict(list);formatReject=C.Counter()
for i,r in enumerate(allrows):
 if r['en_text'] not in lookup or scbc[r['en_text']]!=1:continue
 t=r['th_text']
 if not eligible(t):formatReject['format-contact-longdigit-or-length']+=1;continue
 doc,inst,turn,speaker=lookup[r['en_text']];domain=inst.split('-')[0]
 shape='latin'if re.search('[A-Za-z]',t)else 'digit'if re.search('[0-9๐-๙]',t)else 'plain'
 sourcegroups[domain,speaker,shape].append({'text':t,'csvRow0':i,'document':doc,'instruction':inst,'turn':turn,'speaker':speaker,'domain':domain,'shape':shape,'source':'SCB-MT-EN-TH-2020-task_master_1-human-professional-translation','license':'CC-BY-SA-4.0','sourceURL':'https://github.com/vistec-AI/dataset-releases/releases/tag/scb-mt-en-th-2020_v1.0','upstreamURL':f'https://github.com/google-research-datasets/Taskmaster/blob/{REV}/TM-1-2019/self-dialogs.json','upstreamLicense':'CC-BY-4.0','attribution':'AIResearch/VISTEC/depa, SCB-MT-EN-TH-2020 v1.0 (Lowphansirikul et al.), Thai professional translation; upstream Taskmaster-1, Byrne et al. Google LLC','upstreamEnglishSha256':H(r['en_text']),'partition':'train','family':doc})
# Presample fixed up to 60 per source/role/shape solely by raw hash and document ID (no scores).
raw=[]
for k,a in sorted(sourcegroups.items()):
 a.sort(key=lambda r:H('T194-candidate-v1:'+str(r['csvRow0'])+':'+r['document']+':'+r['text']))
 raw.extend(a[:60])
print('raw candidates',len(raw),flush=True)
ss=[norm(r['text'])for r in raw];gs=list(map(G,ss));ix=C.defaultdict(list)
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
rawmap(W/'payank-t186-new-natural/raw-map-private.json','T186-full-raw-including-final-train')
regpath=W/'payank-validation-reserve-registry-private.json';reg=json.loads(regpath.read_text())
assert {'T143','T144','T155','T159','T164','T172','T177','T178','T187','T190'} <= {r['id'].split('-')[0] for r in reg['reserves']}
for r in reg['reserves']:
 p=W/r['map'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256'];rawmap(p,'reserve-'+r['id'])
assert refs['reserve-T187']==9932 and refs['reserve-T190']==131
for k in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 jsonl(R/'verification/benchmark/data'/f'{k}.jsonl','official-raw')
assert refs['official-raw']==40073
# Fixed 6 domains x 2 roles x18 sentences, unique conversation family.
# Per stratum target 3 Latin, 4 non-Latin digit, 11 plain, backfill within same domain/role only.
groups=C.defaultdict(list)
for i,r in enumerate(raw):
 if i not in bad:groups[r['domain'],r['speaker'],r['shape']].append(i)
for k,a in groups.items():a.sort(key=lambda i:H('T194-select-v1:'+raw[i]['document']+':'+str(raw[i]['turn'])+':'+ss[i]))
picked=[];used=set();bygroup=C.Counter()
def draw(k):
 while groups[k]:
  i=groups[k].pop(0);doc=raw[i]['document']
  if doc in used:bad[i]='same-dialog-family';continue
  if any(near(ss[i],gs[i],ss[j],gs[j],len(gs[i]&gs[j])) for j in picked):bad[i]='within-near';continue
  picked.append(i);used.add(doc);bygroup[k]+=1;return True
 return False
domainroles=sorted({k[:2]for k in sourcegroups})
assert len(domainroles)==12
for d,s in domainroles:
 for shape,n in [('latin',3),('digit',4),('plain',11)]:
  for _ in range(n):
   if not draw((d,s,shape)):break
 while sum(bygroup[d,s,q]for q in ('latin','digit','plain'))<18:
  if not any(draw((d,s,q))for q in ('plain','digit','latin')):break
assert len(picked)==216 and len(used)==216 and all(sum(bygroup[d,s,q]for q in ('latin','digit','plain'))==18 for d,s in domainroles)
picked.sort(key=lambda i:H('T194-blind-v1:'+ss[i]));mapping={};batches=[[]for _ in range(6)]
for k,i in enumerate(picked,1):
 r=raw[i];key=f'D{k:04d}';r['textSha256']=H(r['text']);mapping[key]=r;batches[(k-1)%6].append({'reviewId':key,'text':r['text']})
for i,g in enumerate(batches,1):(P/f'raw-batch-{i}.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in g))
(P/'raw-map-private.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2)+'\n')
out={'scope':'Training candidates only. Professionally human-translated Thai service role-play sentences, original Taskmaster written self-dialogs train IDs only; no web/private conversations, audio, synthetic text, model, previous held labels/predictions. Raw references only exclusion.','source':{'release':'https://github.com/vistec-AI/dataset-releases/releases/tag/scb-mt-en-th-2020_v1.0','download':'https://github.com/vistec-AI/dataset-releases/releases/download/scb-mt-en-th-2020_v1.0/scb-mt-en-th-2020.zip','subDataset':'task_master_1','license':'CC BY-SA 4.0','upstreamRepo':'https://github.com/google-research-datasets/Taskmaster','upstreamRevision':REV,'upstreamLicense':'CC BY 4.0','archiveSHA256':hashlib.sha256((P/'scb-release-private.zip').read_bytes()).hexdigest(),'csvSHA256':hashlib.sha256(cf.read_bytes()).hexdigest(),'selfDialogsSHA256':hashlib.sha256(sf.read_bytes()).hexdigest(),'trainIdsSHA256':hashlib.sha256(tf.read_bytes()).hexdigest(),'originalTrainDialogs':len(ids),'csvRows':len(allrows)},'sourceEligibleByDomainRoleShape':{':'.join(k):len(v)for k,v in sourcegroups.items()},'formatExcluded':dict(formatReject),'preselectedCandidates':len(raw),'referenceCounts':dict(refs),'registrySHA256':hashlib.sha256(regpath.read_bytes()).hexdigest(),'exclusions':dict(C.Counter(bad.values())),'rows':len(picked),'uniqueSourceDialogs':len(used),'byDomainRoleShape':{':'.join(k):v for k,v in bygroup.items()},'latinRows':sum(bool(re.search('[A-Za-z]',raw[i]['text']))for i in picked),'digitRows':sum(bool(re.search('[0-9๐-๙]',raw[i]['text']))for i in picked),'lengthRange':[min(len(raw[i]['text'])for i in picked),max(len(raw[i]['text'])for i in picked)],'batchSizes':list(map(len,batches)),'mapSHA256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest(),'batchSHA256':[hashlib.sha256((P/f'raw-batch-{i}.jsonl').read_bytes()).hexdigest()for i in range(1,7)]}
(P/'selection-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
