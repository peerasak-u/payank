"""Deterministic news train/dev/test split without using model predictions."""
import argparse, hashlib, json, importlib.util, re
from pathlib import Path
here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('r5',here/'sample-round5.py');r5=importlib.util.module_from_spec(spec);spec.loader.exec_module(r5)
p=argparse.ArgumentParser();p.add_argument('nutcha',type=Path);p.add_argument('proxy',nargs=2,type=Path);p.add_argument('out',type=Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
source=a.nutcha.read_bytes(); lines=source.decode().splitlines();old=[json.loads((here/f'round{i}-news-manifest.json').read_text()) for i in (5,6)]
assert all(hashlib.sha256(source).hexdigest()==m['source_sha256'] for m in old)
forbidden=r5.previous()
for x in json.loads((here/'round6-sealed-100.json').read_text()):forbidden.add(r5.normalized(x['text']))
for m in old:
 for r in m['samples']:forbidden.add(r5.normalized(r5.parse_line(lines[r['source_line']-1])[0]))
for f in a.proxy:forbidden.update(r5.normalized(r['text']) for r in json.loads(f.read_text()))
seen=set(forbidden);pool=[]
oldlines={r['source_line'] for m in old for r in m['samples']}
thai=re.compile(r'^[ก-ฮะ-ฺเ-ไๅ็-๎]+$')
for n,line in enumerate(lines,1):
 if n in oldlines:continue
 # Remove marked entities entirely, then extract contiguous Thai runs.
 line=re.sub(r'<NE[^>]*>.*?</NE[^>]*>', '^<skip>^',line)
 parts=[];runs=[]
 for token in line.split('^')+['<end>']:
  if thai.fullmatch(token):parts.append(token)
  elif parts:runs.append(parts);parts=[]
 for j,parts in enumerate(runs):
  text=''.join(parts);k=r5.normalized(text)
  if len(text)<12 or len(text)>110 or k in seen:continue
  seen.add(k);cat='short_run' if len(text)<=35 else 'long_run'
  pool.append({'id':f'nutcha-line-{n}-run-{j}','category':cat,'text':text,'syllables':parts,'source_line':n,'sha256':r5.digest(text)})
# Partition by contiguous source-line blocks, preventing immediate neighboring lines from being in different splits.
sets={'train':[],'dev':[],'test':[]}
for r in pool:
 block=(r['source_line']-1)//10; h=int(r5.digest(f'payank-r7-block-v1:{block}')[:8],16)%100
 sets['test' if h<20 else 'dev' if h<35 else 'train'].append(r)
for k,rows in sets.items():
 rows.sort(key=lambda r:r5.digest(f'payank-r7-rank-v1:{r["id"]}'))
 if k=='test': reserve=rows[300:500]; fresh=rows[500:700]
 if k in ('test','dev'): rows=sets[k]=rows[:300]
 (a.out/(k+'.json')).write_text(json.dumps(rows,ensure_ascii=False))
sets['reserve']=reserve
sets['fresh']=fresh
(a.out/'fresh.json').write_text(json.dumps(fresh,ensure_ascii=False))
(a.out/'reserve.json').write_text(json.dumps(reserve,ensure_ascii=False))
manifest={'source_repo':old[0]['source_repo'],'source_revision':old[0]['source_revision'],'source_path':old[0]['source_path'],'source_sha256':old[0]['source_sha256'],'rule':'10-line blocks, 20% test/15% dev/65% train, cap dev/test 300','splits':{k:{'count':len(rows),'sha256':hashlib.sha256((a.out/(k+'.json')).read_bytes()).hexdigest()} for k,rows in sets.items()}}
(here/'round8-news-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print({k:len(v) for k,v in sets.items()})
