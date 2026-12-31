"""Create private recovery archive of verified immutable checkpoints only. No corpus or official test data."""
import pathlib,json,tarfile,io,hashlib,os
root=pathlib.Path(__file__).parent;items=[];meta={}
for name in ('s3','t1','s4','s5','s6','s7','s8','s9'):
 p=root/name/'models';info=p/'checkpoint-info.json'
 if not info.is_file():continue
 raw=info.read_bytes();d=json.loads(raw);f=p/d['filename'];f=f if f.is_file() else p/'checkpoint.pt';b=f.read_bytes();assert hashlib.sha256(b).hexdigest()==d['sha256'],name
 items.append((name+'/models/checkpoint.pt',b));items.append((name+'/models/checkpoint-info.json',raw));meta[name]={'epoch':d['epoch'],'best':d['best'],'sha256':d['sha256'],'fingerprint':d['fingerprint']}
assert items,'No complete epoch to back up'
out=root/'Payank-training-checkpoint.tar.gz';tmp=out.with_suffix(f'.{os.getpid()}.tmp');manifest=json.dumps({'schema':1,'checkpoints':meta},indent=2).encode();items.append(('backup-manifest.json',manifest))
with tarfile.open(tmp,'w:gz',compresslevel=1) as t:
 for n,b in items:
  i=tarfile.TarInfo(n);i.size=len(b);t.addfile(i,io.BytesIO(b))
os.replace(tmp,out);print(json.dumps({k:{'epoch':v['epoch'],'sha256':v['sha256']} for k,v in meta.items()}));print(out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
