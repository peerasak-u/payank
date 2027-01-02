import json,hashlib,urllib.request,pathlib,concurrent.futures,time
P=pathlib.Path('.');D=P/'html-private';D.mkdir(exist_ok=True)
tree=json.load(open('tree-private.json'));sel=json.load(open('selected-private.json'));index=next(x for x in tree['tree']if x['path']=='index.html')
commit='4cdce609c10750ed239d81ad308557844d010647'
def download(e):
 p=e['path'];fn=D/(hashlib.sha256(p.encode()).hexdigest()+'.html')
 url=f'https://raw.githubusercontent.com/iot-kmutnb/blogs/{commit}/{p}'
 # fixed exact page, at most one retry on transient fetch, no alternative paths
 for att in range(2):
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'research-source-validation/1.0'})
   with urllib.request.urlopen(req,timeout=20) as r:b=r.read(2_000_000)
   break
  except Exception as ex:
   if att: return {'path':p,'error':type(ex).__name__}
   time.sleep(.5)
 sha=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
 if len(b)!=e['size'] or sha!=e['sha']:return {'path':p,'error':'blob mismatch'}
 fn.write_bytes(b)
 return {'path':p,'local':str(fn),'bytes':len(b),'sha':sha}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as exe:
 out=list(exe.map(download,[index]+sel))
assert len(out)==len(sel)+1
json.dump(out,open('fetch-private.json','x'),indent=2)
print({'fetched':sum('local'in r for r in out),'failed':sum('error'in r for r in out),'totalBytes':sum(r.get('bytes',0)for r in out)})
