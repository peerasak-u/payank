"""Apply T6 reviewed run-only labels and vetted lexical consistency rules on unchanged T5 final train.
No official corpus or benchmark metrics. Preserve source identities and verified offsets."""
import json,hashlib,pathlib,collections
P=pathlib.Path('quality-t6');src=pathlib.Path('quality-t5/final-train.jsonl');verify=json.load(open(P/'reviewed-cuts.json'));raw=json.load(open(P/'review.json'));bad={11,13,27,29,34,36,39};badkeys={raw[i]['sourceRowSha'] for i in bad}
by=collections.defaultdict(list)
for x in verify:by[x['sourceRowSha']].append(x)
rule=json.load(open(P/'rules.json'));merges={tuple(x):''.join(x) for x in rule['merges']};splits=rule['splits'];stats=collections.Counter();applied=set();rulecounts=collections.Counter();examples=[]
def u16(s):return len(s.encode('utf-16-le'))//2
def norm(ts):
 out=[];i=0;c=collections.Counter()
 while i<len(ts):
  found=False
  for k in (4,3,2):
   a=tuple(ts[i:i+k])
   if a in merges:
    out.append(merges[a]);i+=k;c['merge:'+merges[a]]+=1;found=True;break
  if found:continue
  if ts[i] in splits:out.extend(splits[ts[i]]);c['split:'+ts[i]]+=1
  else:out.append(ts[i])
  i+=1
 return out,c
def cuts(ts):
 p=0;c={0}
 for t in ts:p+=u16(t);c.add(p)
 return c
def legal(s,i):
 if i==0 or i==len(s):return True
 thai=lambda x:'\u0e01'<=x<='\u0e3a' or '\u0e40'<=x<='\u0e4e'
 return not(thai(s[i-1]) and thai(s[i]) and (s[i] in 'ัิีึืฺุู็่้๊๋์ํ๎' or s[i-1] in 'เแโใไ'))
out=[]
for line in src.open():
 r=json.loads(line);t=r['text'];key=hashlib.sha256(t.encode()).hexdigest();stats['before']+=1
 if key in badkeys:stats['quarantinedTypo']+=1;continue
 offs={0:0};p=0
 for i,ch in enumerate(t):p+=u16(ch);offs[p]=i+1
 old=cuts(r['tokens']);cur=old.copy()
 if key in by:
  for a in by[key]:
   assert a['source']==r['source'];x,y=a['runStart'],a['runEnd'];s=t[offs[x]:offs[y]]
   k=hashlib.sha256(json.dumps([r['source'],t,x,y,s],ensure_ascii=False,separators=(',',':')).encode()).hexdigest();assert k==a['runKey'];assert a['cuts'][-1]==y-x
   cur={c for c in cur if not x<c<y}|{x+c for c in a['cuts']};applied.add(a['id'])
  stats['reviewedRows']+=1
  ed=sorted(cur);ts=[t[offs[a]:offs[b]] for a,b in zip(ed,ed[1:])]
 elif r['source'] in ['wiki','tatoeba','talpco-weakword','syntheticNER']:
  ts,cc=norm(r['tokens']);cur=cuts(ts)
  if cur!=old:
   rulecounts.update(cc);stats['ruleRows']+=1;examples.append({'rowSha':key,'source':r['source'],'rules':dict(cc),'before':'|'.join(r['tokens']),'after':'|'.join(ts)})
 else:ts=r['tokens']
 assert ''.join(ts)==t
 for c in cur-old:assert legal(t,offs[c])
 d=old^cur
 if d:
  stats['changedRows']+=1;stats['changedCuts']+=len(d)
  r['tokens']=ts;r['verifiedCuts']=sorted(set(r.get('verifiedCuts',[]))|d)
 out.append(r)
# Any accepted review sharing row with typo is intentionally quarantined.
expected={x['id'] for x in verify if x['sourceRowSha'] not in badkeys};assert applied==expected
p=P/'final-train.jsonl';p.write_text(''.join(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n' for x in out))
(P/'rule-examples.json').write_text(json.dumps(examples,ensure_ascii=False));stats['after']=len(out)
report={'stats':stats,'rules':rulecounts,'baseSha':hashlib.sha256(src.read_bytes()).hexdigest(),'trainSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'notes':'Only independently train-derived lexical consistency rules and manual T6 corrections. Typo examples quarantined, uncertain names not corrected. Data only.'}
(P/'summary.json').write_text(json.dumps(report,indent=2));print(report)
