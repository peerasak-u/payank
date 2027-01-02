import urllib.parse,urllib.request,json
from pathlib import Path
base='https://allaboutbasic.blogspot.com/feeds/posts/summary'
params={'alt':'json','max-results':'200','published-max':'2022-11-01T00:00:00+07:00','fields':'feed(entry(title,link,published,updated),openSearch:totalResults,openSearch:itemsPerPage,openSearch:startIndex)'}
out={'scope':'one projected title/URL/date metadata request only; no bodies retained'}
try:
 with urllib.request.urlopen(urllib.request.Request(base+'?'+urllib.parse.urlencode(params),headers={'User-Agent':'Payank-source-metadata/1.0'}),timeout=25)as r:
  assert r.status==200
  b=r.read(300001)
  assert len(b)<=300000,'metadata cap'
 obj=json.loads(b)
 f=obj['feed'];entries=f.get('entry',[]);assert len(entries)<=200
 # Fail closed for ignored projection, never persist unexpected fields.
 assert all(set(e)<= {'title','link','published','updated'}for e in entries),'projection unsupported'
 known=set(json.loads(Path('../T484-allaboutbasic-metadata/inventory-private.json').read_text()))
 keep=[]
 for e in entries:
  links=[v.get('href')for v in e.get('link',[])if v.get('rel')=='alternate']
  if len(links)!=1 or links[0] not in known:continue
  p=e['published']['$t'];u=e['updated']['$t'];t=e['title']['$t']
  if p[:10]>='2022-11-01' or not t.strip():continue
  keep.append({'url':links[0],'title':t,'published':p,'updated':u})
 unique=len({e['url']for e in keep})
 out.update(entries=len(entries),matchUnique=unique,metadataPass=unique>=120 and unique==len(keep))
 if out['metadataPass']:Path('titles-private.json').open('x').write(json.dumps(keep,ensure_ascii=False))
except Exception as ex:out.update(errorType=type(ex).__name__,reason='partial metadata request failed or projection not proven',metadataPass=False)
Path('metadata-aggregate.json').open('x').write(json.dumps(out,indent=2)+'\n')
print(json.dumps(out))
