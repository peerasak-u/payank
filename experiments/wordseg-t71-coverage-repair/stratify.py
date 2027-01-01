"""Deterministic source-stratified family grouping before model fitting. No label scores."""
import pathlib,json,hashlib,collections,re
P=pathlib.Path.cwd();p=P/'legal-private.jsonl';rows=list(map(json.loads,p.read_text().splitlines()))
norm=lambda t:re.sub(r'\s+','',str(t));groups=collections.defaultdict(list)
for r in rows:groups[norm(r['family'])].append(r)
lanes=collections.defaultdict(list)
for f,a in groups.items():lanes[sorted({r['source']for r in a})[0]].append(f)
partition={}
for src,fs in lanes.items():
 fs.sort(key=lambda f:hashlib.sha256(('T71-stratified:'+f).encode()).hexdigest());n=len(fs);nf=max(1,round(n*.18));nh=max(1,round(n*.17))
 for i,f in enumerate(fs):partition[f]='fit'if i<nf else'held'if i<nf+nh else'train'
for r in rows:r['partition']=partition[norm(r['family'])]
p.write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in rows));o={'scope':'Family clusters assigned before fit scoring; stratified by author/pattern lane, no training/test family overlap, previous reviewer input contained raw text only.','families':len(groups),'by_partition':dict(collections.Counter(r['partition']for r in rows)),'by_source':{k:dict(collections.Counter(r['partition']for r in rows if r['source']==k))for k in lanes}}
(P/'split-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o)
