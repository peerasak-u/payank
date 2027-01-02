import urllib.request,urllib.parse,re,json,collections,pathlib,time,hashlib
from lxml import html
base='https://weread.in.th';cats=['articles','review','book-recommend','tips-and-tricks'];allpost={};by={};receipts=[]
for cat in cats:
 initial=f'{base}/category/{cat}/';todo=[initial];visited=set();posts=set()
 while todo:
  u=todo.pop(0)
  if u in visited:continue
  if len(visited)>=30:raise RuntimeError('pagination cap reached; incomplete inventory')
  if not re.fullmatch(re.escape(initial)+r'(?:page/[1-9][0-9]*/)?',u):raise RuntimeError('not exact category metadata')
  req=urllib.request.Request(u,headers={'User-Agent':'research-metadata/1.0'})
  with urllib.request.urlopen(req,timeout=20)as r:
   if urllib.parse.urlsplit(r.geturl()).netloc!='weread.in.th':raise RuntimeError('redirect')
   b=r.read(1000000)
  visited.add(u);doc=html.fromstring(b)
  for h in doc.xpath('//h2'):
   p=h.getparent();url=p.get('href','') if p.tag=='a' else ''
   if re.match(r'^https://weread\.in\.th/20\d{2}/\d{2}/[^?#]+/?$',url):
    url=urllib.parse.unquote(url).rstrip('/')
    posts.add(url);allpost.setdefault(url,[]).append(cat)
  for a in doc.xpath('//a[@href]'):
   h=a.get('href')
   if re.fullmatch(re.escape(initial)+r'page/[1-9][0-9]*/',h) and h not in visited and h not in todo:todo.append(h)
  receipts.append({'url':u,'sha256':hashlib.sha256(b).hexdigest(),'uniqueSoFar':len(posts)})
  time.sleep(.25)
 by[cat]={'indexPages':len(visited),'uniquePosts':len(posts)}
print('counts',by,len(allpost))
json.dump({'source':'WeRead category index metadata only','categories':by,'optimisticUniquePosts':len(allpost),'optimisticDistinctRootsUpperBound':len(allpost),'minimumPrereq':65,'pass':len(allpost)>=65},open('metadata-aggregate.json','x'),indent=2)
json.dump(receipts,open('index-receipts-private.json','x'),indent=2)
