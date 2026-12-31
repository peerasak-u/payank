"""Arena-B family-balanced authentic relabel and contextual date marker policy. Independent T6 train only.
Exact row identity, UTF16 legal cut verification, no raw external export."""
import json,collections,pathlib,hashlib,re,unicodedata
P=pathlib.Path('quality-t10');src=pathlib.Path('quality-t6/diverse-train.jsonl')
review={}
for l in (P/'arena-b-reviewed.jsonl').open():
 i,h,c=json.loads(l);assert i not in review;review[i]=(h,set(c))
def u16(s):return len(s.encode('utf-16-le'))//2
def legal(s,i):
 if i==0 or i==len(s):return True
 thai=lambda c:'\u0e01'<=c<='\u0e3a' or '\u0e40'<=c<='\u0e4e'
 return not(thai(s[i-1]) and thai(s[i]) and (s[i] in 'ัิีึืฺุู็่้๊๋์ํ๎' or s[i-1] in 'เแโใไ'))
def cuts(ts):
 p=0;c=set()
 for x in ts:p+=u16(x);c.add(p)
 return c
stats=collections.Counter();sources=collections.defaultdict(collections.Counter);seen=set();out=[]
for i,l in enumerate(src.open()):
 r=json.loads(l);t=r['text'];total=u16(t);old=cuts(r['tokens']);old.add(0);o={0:0};p=0
 for j,c in enumerate(t):p+=u16(c);o[p]=j+1
 orig=old.copy();v=set(r.get('verifiedCuts',[]));s=sources[r['source']]
 if i in review:
  h,c=review[i];assert h==hashlib.sha256(t.encode()).hexdigest(),i;assert not v,(i,v);assert all(x in o and 0<x<total for x in c)
  old=c|{0,total};stats['reviewedRows']+=1;s['reviewedRows']+=1;stats['reviewedCutChanges']+=len(orig^old);s['reviewedCutChanges']+=len(orig^old);v|=(orig^old)
  # Verified whole-row review: activate all legal Thai internal positions via qualityReviewed flag downstream.
  r['qualityReviewed']=True;r['weight']=max(r.get('weight',1),min(3.,r.get('weight',1)*2.0))
 # Only date marker immediately before numeral, with span endpoints already known.
 for m in re.finditer(r'วันที่(?=\s*[0-9๐-๙])',t):
  a=u16(t[:m.start()]);b=u16(t[:m.end()]);cp=u16(t[:m.start()+len('วัน')])
  if a in old and b in old and cp in old and cp not in v:
   old.remove(cp);v.add(cp);stats['numericDateRepairs']+=1;s['numericDateRepairs']+=1
 # Re-check every cut newly introduced in actual Thai runs.
 assert all(legal(t,o[x]) for x in old-orig),(i,old-orig)
 pts=sorted(old);r['tokens']=[t[o[a]:o[b]] for a,b in zip(pts,pts[1:])];assert ''.join(r['tokens'])==t
 if v:r['verifiedCuts']=sorted(v)
 k=''.join(c for c in unicodedata.normalize('NFC',t) if not c.isspace());assert k not in seen;seen.add(k);out.append(r)
assert stats['reviewedRows']==len(review),stats
# Include T7 new clean contextual rows; same source and weight.
for l in open('quality-t7/train.jsonl'):
 r=json.loads(l);k=''.join(c for c in unicodedata.normalize('NFC',r['text']) if not c.isspace());assert k not in seen;seen.add(k);out.append(r)
p=P/'train.jsonl';p.write_text(''.join(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n' for r in out))
report={'stats':stats,'bySource':sources,'rows':len(out),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'baseSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'reviewSha256':hashlib.sha256((P/'arena-b-reviewed.jsonl').read_bytes()).hexdigest(),'notes':'Reviewed exact UTF16 offsets and contextual วันที่ before numeral only. User corpus independent, no official test data. Raw review private.'}
(P/'summary.json').write_text(json.dumps(report,indent=2));print(report)
