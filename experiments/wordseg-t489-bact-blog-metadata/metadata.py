import json,re,urllib.request,xml.etree.ElementTree as E,collections
from pathlib import Path
base='https://bact.blogspot.com'
def get(u,cap=1_500_000):
 with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Payank-source-metadata/1.0'}),timeout=25)as r:
  assert r.status==200;b=r.read(cap+1);assert len(b)<=cap;return b
s=E.fromstring(get(base+'/sitemap.xml'))
links=[i.text for i in s.findall('.//{*}loc') if i.text]
# only follow sitemap-page endpoints on original public host, not posts.
assert 1<=len(links)<=10 and all(re.fullmatch(r'https://bact\.blogspot\.com/sitemap\.xml\?page=\d+',i)for i in links)
paths=set()
for u in links:
 d=E.fromstring(get(u))
 paths.update(i.text for i in d.findall('.//{*}loc')if i.text and re.fullmatch(r'https://bact\.blogspot\.com/\d{4}/\d{2}/[^/]+\.html',i.text))
years=collections.Counter(p.split('/')[3] for p in paths)
out={'scope':'official sitemap URL-only metadata; no posts or media','sitemapPages':len(links),'postURLCount':len(paths),'yearCounts':dict(sorted(years.items())),'pre2012':sum(v for y,v in years.items()if y<'2012'),'dateCountGate':sum(v for y,v in years.items()if y<'2012')>=500}
try:
 f=json.loads(get(base+'/feeds/posts/summary?alt=json&max-results=0'))['feed'];assert int(f['openSearch$itemsPerPage']['$t'])==0 and not f.get('entry')
 out['zeroRowFeedCount']=int(f['openSearch$totalResults']['$t'])
 sub=f.get('subtitle',{}).get('$t','');out['zeroRowLicenseMention']=bool(re.search(r'Creative Commons|ครีเอทีฟ.?คอมมอนส์',sub,re.I))
except Exception as ex:out['zeroRowFeedError']=type(ex).__name__
Path('inventory-private.json').open('x').write(json.dumps(sorted(paths)));Path('metadata-aggregate.json').open('x').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
