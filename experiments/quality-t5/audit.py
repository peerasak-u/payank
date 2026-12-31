"""Manual sample review verification and aggregate; never reads benchmark."""
from pathlib import Path
import json,collections,math,hashlib
P=Path('quality-t5'); rows=json.loads((P/'sample.json').read_text());grades={}
for l in (P/'grades.tsv').read_text().splitlines():
 if l.startswith('#'):continue
 i,g,why=l.split('\t');grades[int(i)]=(int(g),why)
assert set(grades)==set(range(len(rows)))
edits=collections.defaultdict(list)
for l in (P/'review-edits.tsv').read_text().splitlines():
 if l.startswith('#'):continue
 i,a,b=l.split('\t');a=a.split('|');b=b.split('|');assert ''.join(a)==''.join(b);edits[int(i)].append((a,b))
def cut(ts):
 p=0;c=set()
 for t in ts:p+=len(t);c.add(p)
 return c-{p}
def thai(s):return '\u0e01'<=s<='\u0e3a' or '\u0e40'<=s<='\u0e4e'
def legal(s,i):return not (s[i] in 'ัิีึืฺุู็่้๊๋์ํ๎' or s[i-1] in 'เแโใไ')
def apply(tokens,a,b):
 result=[];i=0;n=0
 while i<len(tokens):
  if tokens[i:i+len(a)]==a:result+=b;i+=len(a);n+=1
  else:result.append(tokens[i]);i+=1
 assert n, (a,b)
 return result,n
out=[];agg=collections.defaultdict(collections.Counter)
for r in rows:
 i=r['id'];t=r['tokens'];new=t.copy();g,why=grades[i];c=agg[r['source']]
 for a,b in edits[i]:new,n=apply(new,a,b)
 assert ''.join(new)==r['text']
 old=cut(t);fixed=cut(new);added=fixed-old;removed=old-fixed
 for x in added:
  if thai(r['text'][x]) and thai(r['text'][x-1]):assert legal(r['text'],x),(i,x)
 c['n']+=1;c[f'grade{g}']+=1;c['rowsWithConfidentEdits']+=bool(added or removed);c['addedCuts']+=len(added);c['removedCuts']+=len(removed);c['oldCuts']+=len(old);c['reviewCuts']+=len(fixed);c['tp']+=len(old&fixed)
 out.append(dict(id=i,source=r['source'],row=r['row'],rowSha=r['rowSha'],grade=g,flag=why,addedCuts=sorted(added),removedCuts=sorted(removed)))
for s,c in agg.items():c['partialReviewBoundaryF1']=round(2*c['tp']/max(1,c['oldCuts']+c['reviewCuts'])*100,2)
# Partial review only confident adjustments; not gold benchmark.
(P/'audit-cuts.json').write_text(json.dumps(out,indent=2));(P/'summary.json').write_text(json.dumps({'bySource':agg,'notes':'Uniform source-stratified small sample. Subjective semantic grades, conservative partial boundary edits only, not human gold or corpus-wide accuracy.'},indent=2))
for s,c in agg.items():print(s,c['n'],'natural',c['grade2'],'template',c['grade1'],'reject',c['grade0'],'changed',c['rowsWithConfidentEdits'],'cuts+',c['addedCuts'],'-',c['removedCuts'])
