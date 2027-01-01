import gzip,json,collections,sys,unicodedata,re
from pathlib import Path
p=Path(sys.argv[1] if len(sys.argv)>1 else 'payank-clean-v13-10698-private.jsonl.gz')
rows=[r for r in map(json.loads,gzip.open(p,'rt')) if r.get('partition')=='train']
assert all(r['partition']=='train' for r in rows)
def lens(s): return len(s.encode('utf-16-le'))//2
def cuts(ts): 
 n=0; c=set()
 for t in ts[:-1]:n+=lens(t);c.add(n)
 return c
out={'train_rows':len(rows),'source_counts':dict(collections.Counter(r.get('contextSource') for r in rows)),'tasks':{}}
for field,mask in [('tokens','shortMaskPositions'),('longTokens','longMaskPositions')]:
 agg={}
 for n in [3,5,8]:
  groups=collections.defaultdict(lambda: [[],[]]); total=0
  for r in rows:
   t=r['text']; cuts_=cuts(r[field]); masked=set(r.get(mask,[]))
   for pos in range(n,len(t)-n+1):
    # simple conservative candidates: Thai-only letter boundaries, never inside combining sequence
    if unicodedata.category(t[pos]).startswith('M') or not all('\u0e01'<=c<='\u0e5b' for c in t[pos-n:pos+n]):continue
    offset=lens(t[:pos])
    if offset in masked:continue
    label=int(offset in cuts_)
    groups[t[pos-n:pos+n]].__getitem__(label).append((r['id'],r.get('contextSource'))); total+=1
  # duplicate whole sentence rows cannot count as support; corpus is deduped but check.
  conflict=[(k,a,b) for k,(a,b) in groups.items() if a and b]
  cross=[(k,a,b) for k,a,b in conflict if len(set(v for _,v in a+b))>1]
  balanced=[(k,a,b) for k,a,b in conflict if len(a)>=2 and len(b)>=2]
  agg[str(n)]={'observations':total,'groups':len(groups),'conflict_groups':len(conflict),'minority_observations':sum(min(len(a),len(b)) for _,a,b in conflict),'affected_rows':len(set(i for _,a,b in conflict for i,_ in a+b)),'cross_source_groups':len(cross),'balanced_groups':len(balanced)}
  if n==8:
   # private training-only triage list, use conflict locator instead of modifying labels
   (Path(__file__).parent/f'{field}-context8-private.json').write_text(json.dumps([{'context':k[:n]+'|'+k[n:],'noCut':a,'cut':b} for k,a,b in sorted(conflict,key=lambda x:min(len(x[1]),len(x[2])),reverse=True)],ensure_ascii=False,indent=2))
 out['tasks'][field]=agg
# short lexicalization variation at prefixes at single token start vs standalone prefix
prefixes=['การ','ความ','ผู้','คน','นัก','ที่']
prefixstats={}
for prefix in prefixes:
 data=collections.defaultdict(lambda:collections.Counter())
 for r in rows:
  offset=0
  for i,tok in enumerate(r['tokens']):
   if tok==prefix and i+1<len(r['tokens']) and re.match(r'^[\u0e01-\u0e2e]',r['tokens'][i+1]):
    key=r['tokens'][i+1]; action='split'
   elif tok.startswith(prefix) and len(tok)>len(prefix) and re.match(r'^[\u0e01-\u0e2e]',tok[len(prefix):]):
    key=tok[len(prefix):]; action='join'
   else:
    offset+=lens(tok);continue
   if offset+lens(prefix) not in r.get('shortMaskPositions',[]):data[key][action]+=1
   offset+=lens(tok)
 both={k:v for k,v in data.items() if v['join'] and v['split']}
 prefixstats[prefix]={'join':sum(v['join'] for v in data.values()),'split':sum(v['split'] for v in data.values()),'variable_suffixes':len(both),'affected_occurrences':sum(sum(v.values()) for v in both.values()),'minority_occurrences':sum(min(v.values()) for v in both.values())}
 (Path(__file__).parent/f'prefix-{prefix}-private.json').write_text(json.dumps(both,ensure_ascii=False,indent=2))
out['productive_prefix_variation']=prefixstats
out['structural']={
 'duplicate_text_rows':len(rows)-len(set(r['text'] for r in rows)),
 'reconstruction_errors':sum(''.join(r['tokens'])!=r['text'] or ''.join(r['longTokens'])!=r['text'] for r in rows),
 'nesting_errors':sum(not cuts(r['longTokens'])<=cuts(r['tokens']) for r in rows),
 'whitespace_mixed_rows':sum(any(re.search(r'\s',t) and not t.isspace() for t in r['tokens']+r['longTokens']) for r in rows),
 'short_mask_rows':sum(bool(r.get('shortMaskPositions')) for r in rows),
 'long_mask_rows':sum(bool(r.get('longMaskPositions')) for r in rows),
 'short_mask_count':sum(len(r.get('shortMaskPositions',[])) for r in rows),
 'long_mask_count':sum(len(r.get('longMaskPositions',[])) for r in rows),
}
print(json.dumps(out,ensure_ascii=False,indent=2))
