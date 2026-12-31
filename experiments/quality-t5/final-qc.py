"""Final train-only quality pass: quarantine extreme single-character fragment rows and repetitive list frames."""
import pathlib,json,collections,re,hashlib,unicodedata
P=pathlib.Path('quality-t5');rows=[json.loads(l) for l in open(P/'clean-train.jsonl')];before=collections.Counter(r['source'] for r in rows);out=[];reasons=collections.Counter();groups=collections.defaultdict(list)
TH=re.compile(r'^[ก-ฮะ-ฺเ-๎]+$');allow={'ณ','ก็','ๆ','ฯ','ธ','พ','ม'}
def flags(r):
 t=[x for x in r['tokens'] if TH.fullmatch(x)]
 short=sum(len(x)==1 and x not in allow for x in t)
 if len(t)>=5 and short>=3 and short/len(t)>.15:return 'extreme_character_fragments'
 # Titles/lists are legitimate, but duplicate templated headings need not dominate.
 if t and t[0] in {'รายชื่อ','รายการ'}:
  p=tuple(t[:min(4,len(t))])
  if len(t)<=18:return ('list',p)
 return None
for i,r in enumerate(rows):
 if r['source']=='wiki':
  f=flags(r)
  if isinstance(f,str):reasons[f]+=1;continue
  if f:groups[f].append((i,r));continue
 out.append((i,r))
for f,group in groups.items():
 # Prefer full forms with less fragmentation; retain at most 4 structurally near-identical titles.
 group.sort(key=lambda z:(sum(len(x)==1 for x in z[1]['tokens']),-len(z[1]['text']),z[0]))
 out.extend(group[:4]);reasons['repeated_list_prefix']+=max(0,len(group)-4)
out.sort();a=[r for _,r in out];after=collections.Counter(r['source'] for r in a);assert len(a)+sum(reasons.values())==len(rows)
seen=set();defnorm=lambda t:''.join(c for c in unicodedata.normalize('NFC',t) if not c.isspace())
for r in a:
 assert ''.join(r['tokens'])==r['text'];k=defnorm(r['text']);assert k not in seen;seen.add(k)
p=P/'final-train.jsonl';p.write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in a))
report={'before':before,'after':after,'excludedReasons':reasons,'rows':len(a),'normalizedUniqueRows':len(seen),'trainSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'sourceSha256':hashlib.sha256((P/'clean-train.jsonl').read_bytes()).hexdigest(),'notes':'Conservative extreme fragmentation and duplicate list prefix cap. No official data. Retains natural authentic prose and most distinct NER contexts; avoids treating all proper names as errors.'}
(P/'final-qc-summary.json').write_text(json.dumps(report,indent=2));print(report)
