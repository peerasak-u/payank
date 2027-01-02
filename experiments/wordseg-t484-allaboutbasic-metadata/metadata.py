import json,re,urllib.request,xml.etree.ElementTree as E
from pathlib import Path
base='https://allaboutbasic.blogspot.com'
def get(url,cap=1_000_000):
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Payank-source-metadata/1.0'}),timeout=25) as r:
  assert r.status==200
  b=r.read(cap+1);assert len(b)<=cap;return b
f=json.loads(get(base+'/feeds/posts/summary?alt=json&max-results=0&published-max=2022-11-01T00%3A00%3A00%2B07%3A00'))['feed']
assert int(f['openSearch$itemsPerPage']['$t'])==0 and not f.get('entry')
n=int(f['openSearch$totalResults']['$t']);sub=f['subtitle']['$t']
# Publisher declaration only: no article body or personal metadata accessed.
assert re.search(r'Creative Commons|ครีเอทีฟคอมมอนส์|ครีเอทีฟ คอมมอนส์',sub,re.I)
assert re.search(r'3\.0',sub)
# Preserve direct scope text privately as governance evidence, not author or raw posts.
Path('publisher-license-private.txt').open('x').write(sub)
u=E.fromstring(get(base+'/sitemap.xml'))
urls={e.text for e in u.findall('.//{*}loc') if e.text and re.fullmatch(r'https://allaboutbasic\.blogspot\.com/\d{4}/\d{2}/[^/]+\.html',e.text)}
old=[v for v in sorted(urls) if v.split('/')[3]+'/'+v.split('/')[4]<'2022/11']
out={'scope':'zero-row publisher metadata and URL-only sitemap; no article bodies or author identities','feedPreCutoffCount':n,'sitemapPostCount':len(urls),'sitemapPreCutoffCount':len(old),'siteScopeLicenseDeclarationPresent':True,'metadataPass':len(old)>=80 and n==len(old)}
Path('inventory-private.json').open('x').write(json.dumps(old));Path('metadata-aggregate.json').open('x').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
