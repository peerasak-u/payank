import urllib.request,json,io,re,collections
import pyarrow.parquet as pq
base='https://huggingface.co/datasets/CohereLabs/aya_dataset'
out={'scope':'range metadata columns only, no input/target text or demographics/IDs stored'}
class RangeFile(io.RawIOBase):
 def __init__(self,url):
  self.url=url;self.pos=0;self.calls=0;self.bytes=0
  req=urllib.request.Request(url,headers={'Range':'bytes=0-0','User-Agent':'Payank metadata analysis/1.0'})
  with urllib.request.urlopen(req,timeout=20)as r:
   assert r.status==206,'range unsupported';cr=r.headers.get('Content-Range','');m=re.fullmatch(r'bytes 0-0/(\d+)',cr);assert m,'range geometry';self.size=int(m.group(1));assert len(r.read(2))==1
  self.calls=1;self.bytes=1
 def readable(self):return True
 def seekable(self):return True
 def tell(self):return self.pos
 def seek(self,offset,whence=0):
  self.pos=offset if whence==0 else self.pos+offset if whence==1 else self.size+offset
  if self.pos<0:raise ValueError('negative')
  return self.pos
 def read(self,n=-1):
  if n<0:raise ValueError('full read prohibited')
  n=min(n,self.size-self.pos)
  if n<=0:return b''
  if n>15_000_000 or self.calls>=80 or self.bytes+n>20_000_000:raise ValueError('range budget')
  a=self.pos;b=a+n-1
  req=urllib.request.Request(self.url,headers={'Range':f'bytes={a}-{b}','User-Agent':'Payank metadata analysis/1.0'})
  with urllib.request.urlopen(req,timeout=25)as r:
   assert r.status==206 and r.headers.get('Content-Range')==f'bytes {a}-{b}/{self.size}','range mismatch';data=r.read(n+1)
  assert len(data)==n;self.pos+=n;self.bytes+=n;self.calls+=1;return data
 def readinto(self,b):
  d=self.read(len(b));b[:len(d)]=d;return len(d)
try:
 with urllib.request.urlopen('https://huggingface.co/api/datasets/CohereLabs/aya_dataset',timeout=20)as r:j=json.load(r)
 sha=j.get('sha');assert sha=='f9ea04583f02a8f86404ff6c58bf75fe637df8a2'
 files=[f['rfilename']for f in j['siblings']if re.fullmatch(r'data/train-\d+-of-\d+\.parquet',f['rfilename'])]
 out.update(revision=sha,trainParquetCount=len(files),cardLicense=j.get('cardData',{}).get('license'))
 assert len(files)==1 and out['cardLicense']=='apache-2.0'
 f=RangeFile(f'{base}/resolve/{sha}/{files[0]}');p=pq.ParquetFile(f)
 out.update(parquetRows=p.metadata.num_rows,rowGroups=p.metadata.num_row_groups,columnsSelected=['language_code','annotation_type','user_id'])
 assert set(out['columnsSelected']).issubset(p.schema_arrow.names)
 a=collections.Counter();totalThai=0;typeCounts=collections.Counter()
 for batch in p.iter_batches(batch_size=4096,columns=out['columnsSelected'],use_threads=False):
  d=batch.to_pydict()
  for lang,typ,u in zip(d['language_code'],d['annotation_type'],d['user_id']):
   if lang!='tha':continue
   totalThai+=1;typeCounts[str(typ)]+=1
   if typ in ('original-annotations','original_annotations') and isinstance(u,str) and u:a[u]+=1
 out.update(thaiRows=totalThai,thaiAnnotationTypes=dict(typeCounts),thaiOriginalWithOpaqueGroup=sum(a.values()),contributors=len(a),capped15=sum(min(15,v)for v in a.values()),largestContributorCount=max(a.values(),default=0),metadataPotential=sum(a.values())>=150 and len(a)>=10 and sum(min(15,v)for v in a.values())>=150,rangeCalls=f.calls,rangeBytes=f.bytes)
except Exception as e:out['errorType']=type(e).__name__;out['reason']=str(e)[:200]
json.dump(out,open('metadata-aggregate.json','x'),indent=2);print(json.dumps(out))
