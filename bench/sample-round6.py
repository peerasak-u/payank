"""Select a new news holdout from unused Nutcha records, before tuning."""
import argparse, importlib.util, json, hashlib
from pathlib import Path
from collections import Counter
here=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("round5",here/"sample-round5.py")
r5=importlib.util.module_from_spec(spec);spec.loader.exec_module(r5)
p=argparse.ArgumentParser()
p.add_argument("nutcha",type=Path);p.add_argument("old_proxy",nargs=2,type=Path)
p.add_argument("--output",type=Path,required=True);p.add_argument("--manifest",type=Path,default=here/"round6-news-manifest.json")
a=p.parse_args()
old=json.loads((here/"round5-news-manifest.json").read_text())
oldlines={x["source_line"] for x in old["samples"]}
source=a.nutcha.read_bytes()
assert hashlib.sha256(source).hexdigest()==old["source_sha256"]
lines=source.decode("utf-8").splitlines()
forbidden=r5.previous()
for row in json.loads((here/"round6-sealed-100.json").read_text()):forbidden.add(r5.normalized(row["text"]))
for n in oldlines:
 t=r5.parse_line(lines[n-1]);assert t
 forbidden.add(r5.normalized(t[0]))
for f in a.old_proxy:
 forbidden.update(r5.normalized(r["text"]) for r in json.loads(f.read_text()))
seed="payank-round6-news-holdout-v1"
pool={"news_short":[],"news_long":[]}
for n,line in enumerate(lines,1):
 if n in oldlines:continue
 t=r5.parse_line(line)
 if not t:continue
 text,parts,cat=t
 if r5.normalized(text) in forbidden:continue
 pool[cat].append((r5.digest(f"{seed}:{n}:{text}"),n,text,parts))
selected=[]
for cat,items in pool.items():
 seen=set(forbidden)
 for _,n,text,parts in sorted(items):
  key=r5.normalized(text)
  if key in seen:continue
  seen.add(key)
  selected.append({"id":f"nutcha-line-{n}","category":cat,"text":text,"syllables":parts,"source_line":n,"sha256":r5.digest(text)})
  if sum(r["category"]==cat for r in selected)==50:break
assert len(selected)==100,Counter(r["category"] for r in selected)
assert not oldlines.intersection(r["source_line"] for r in selected)
a.output.write_text(json.dumps(selected,ensure_ascii=False,indent=2)+"\n")
a.manifest.write_text(json.dumps({"source_repo":old["source_repo"],"source_revision":old["source_revision"],"source_path":old["source_path"],"source_sha256":old["source_sha256"],"seed":seed,"samples":[{k:r[k] for k in ("id","category","source_line","sha256")} for r in selected]},indent=2)+"\n")
print(Counter(r["category"] for r in selected))
