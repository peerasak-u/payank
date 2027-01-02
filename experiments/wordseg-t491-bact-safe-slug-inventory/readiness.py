import json,re,urllib.parse,collections
from pathlib import Path
u=json.loads(Path('../T489-bact-blog-metadata/inventory-private.json').read_text());assert len(u)==2545
allowed=set('software linux ubuntu debian firefox mozilla browser unicode font typography web website internet html css javascript python programming algorithm database data opensource foss technology computer keyboard localization language dictionary architecture usability accessibility interface design standards education learning license search network'.split())
phrases=['open-source','free-software','translation-tool','creative-commons','open-content','wiki-software']
excluded=set('music song lyric lyrics audio video film movie tv book novel poem review profile diary private contact news politics political hack hacking exploit malware weapon religion'.split())
keep=[];reject=collections.Counter()
for url in u:
 s=urllib.parse.unquote(url.split('/')[-1][:-5]).casefold()
 tokens=set(re.split(r'[-_\W]+',s))
 if s.startswith('blog-post')or not tokens:reject['ambiguous']+=1;continue
 if tokens&excluded:reject['exclude']+=1;continue
 if not(tokens&allowed or any(re.search(r'(?:^|[-_])'+p+r'(?:$|[-_])',s)for p in phrases)):reject['noPositive']+=1;continue
 keep.append(url)
years=collections.Counter(p.split('/')[3]for p in keep)
out={'scope':'URL slug tokens only, not article titles or bodies; no identities','gross':len(u),'qualifiedDescriptiveSlugs':len(keep),'years':dict(sorted(years.items())),'rejectCounts':dict(reject),'pass':len(keep)>=150 and len(years)>=4}
if out['pass']:Path('inventory-private.json').open('x').write(json.dumps(keep))
Path('readiness-aggregate.json').open('x').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
