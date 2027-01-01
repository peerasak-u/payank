"""Mechanical whitespace-token formatting only. No lexical label correction. Refuse any non-roundtripping rows."""
import json,pathlib,re,sys
P=pathlib.Path.cwd();raw={r['reviewId']:r['text']for i in range(1,7)for r in map(json.loads,(P/f'raw-batch-{i}.jsonl').read_text().splitlines())}
def normalize(s):
 out=[]
 for v in s.split('|'):
  if not v:raise ValueError('empty token')
  out.extend(x for x in re.split(r'(\s+)',v)if x)
 return '|'.join(out)
def cuts(s):
 n=0;c=set()
 for t in s.split('|'):n+=len(t.encode('utf-16-le'))//2;c.add(n)
 return c
for name in sys.argv[1:]:
 p=P/name;a=list(map(json.loads,p.read_text().splitlines()));changes=0;bad=0
 for r in a:
  try:
   s=normalize(r['short']);l=normalize(r['long'])
   if s.replace('|','')!=raw[r['reviewId']]or l.replace('|','')!=raw[r['reviewId']]or not cuts(l)<=cuts(s):raise ValueError('roundtrip/nesting')
   changes+=int((s,l)!=(r['short'],r['long']));r['short']=s;r['long']=l
  except (ValueError,KeyError):bad+=1
 # preserve source if anything unparseable, consensus later explicitly quarantines.
 p.write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in a));print(name,len(a),'mechanicalWhitespaceFixRows',changes,'invalid',bad)
