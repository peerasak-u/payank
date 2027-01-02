import json, urllib.request, hashlib, re
from pathlib import Path
base='https://api.github.com/repos/programming-in-th/solutions'
def get(url,cap=2_000_000):
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Payank-source-metadata/1.0','Accept':'application/vnd.github+json'}),timeout=25) as r:
  assert r.status==200
  b=r.read(cap+1);assert len(b)<=cap;return b
def j(url):return json.loads(get(url))
commit='ef32f61bbbd3be0ac16df1935b22b4c8d890c1b8'
c=j(base+'/commits?sha=master&until=2022-10-31T23:59:59Z&per_page=1')
assert len(c)==1 and c[0]['sha']==commit and c[0]['commit']['committer']['date']<'2022-11-01'
tree=c[0]['commit']['tree']['sha'];assert tree=='7a7565e7aae923ff4ab0455130a3362e1b3a481b'
t=j(base+'/git/trees/'+tree+'?recursive=1');assert not t['truncated'] and t['sha']==tree
rows=[{'path':r['path'],'sha':r['sha'],'size':r['size']}for r in t['tree']if r['type']=='blob' and re.fullmatch(r'md/[^/]+\.md',r['path'])]
docs={r['path']:r for r in t['tree']if r['path'] in ['LICENSE','README.md','contributing.md']}
assert len(docs)==3
root='https://raw.githubusercontent.com/programming-in-th/solutions/'+commit+'/'
for n,e in docs.items():
 b=get(root+n,100_000);assert len(b)==e['size'] and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==e['sha']
 s=b.decode()
 if n=='LICENSE':assert 'Creative Commons Attribution 4.0 International' in s
 if n=='README.md':assert 'Solutions' in s and 'contributing.md' in s
 if n=='contributing.md':assert 'Providing code without explaination is **strictly prohibited**' in s
qualified=[r for r in rows if r['size']>=1500];out={'scope':'pinned pre-2022-11-01 GitHub metadata and governance docs only, no editorial bodies','commit':commit,'tree':t['sha'],'dateUTC':c[0]['commit']['committer']['date'],'totalDistinctPaths':len(rows),'distinctBlobs':len({r['sha']for r in rows}),'sizeAtLeast1500':len(qualified),'size600to1499':sum(600<=r['size']<1500 for r in rows),'size200to599':sum(200<=r['size']<600 for r in rows),'license':'CC BY 4.0 International','governanceBlobHashVerified':True,'metadataPass':len(qualified)>=80 and len(rows)==len({r['sha']for r in rows})}
Path('inventory-private.json').open('x').write(json.dumps(qualified))
Path('metadata-aggregate.json').open('x').write(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
