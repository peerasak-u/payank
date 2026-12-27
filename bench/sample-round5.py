"""Prepare fresh external references without reading Payank predictions.

Usage: python bench/sample-round5.py /path/to/Han-solo/data_nutcha/data.txt \
  /path/to/old-proxy/examples/training_data.json /path/to/old-proxy/examples/testing.json \
  --output /tmp/round5-external.json

Do not publish external news text; commit only the line-level manifest.
"""
import argparse
import hashlib
import json
import re
import unicodedata
from pathlib import Path
from collections import Counter

HERE = Path(__file__).resolve().parent
SEED = "payank-round5-2026-12-27-v1"
def digest(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()
def normalized(s):
    return re.sub(r"\s+", "", unicodedata.normalize("NFC", s))
def previous():
    names = ["fixtures","tuning-chat","heldout-chat","shipping-chat-270",
      "shipping-full-30","round3-holdout-100","round3-sealed-60",
      "silent-vowel-dev","silent-vowel-sealed","round5-shipping-200"]
    result=set()
    for name in names:
        for r in json.loads((HERE/(name+".json")).read_text()):
            result.add(normalized(r.get("text",str(r.get("syllables","")).replace("|",""))))
    return result
def parse_line(line):
    # Source uses ^ to delimit syllables, <s> as a space, <p> as paragraph.
    # Drop entire records with named-entity markup, contact-like data, or
    # unusual unparsed tags. Never choose rows based on the tokenizer output.
    if "<NE" in line or re.search(r"\d{5,}|https?://|@",line):
        return None
    parts=[x.replace("<s>"," ").replace("<p>","") for x in line.split("^")]
    parts=[x for x in parts if x]
    while parts and not parts[0].strip():parts.pop(0)
    while parts and not parts[-1].strip():parts.pop()
    if not parts:return None
    parts[0]=parts[0].lstrip()
    parts[-1]=parts[-1].rstrip()
    parts=[x for x in parts if x]
    text="".join(parts)
    if "<" in text or ">" in text or not re.search("[ก-ฮ]",text):return None
    length=len(text)
    if 20<=length<=45:category="news_short"
    elif 46<=length<=110:category="news_long"
    else:return None
    return text,parts,category

def main():
    p=argparse.ArgumentParser()
    p.add_argument("nutcha",type=Path)
    p.add_argument("old_proxy",nargs=2,type=Path)
    p.add_argument("--output",required=True,type=Path)
    p.add_argument("--manifest",type=Path,default=HERE/"round5-news-manifest.json")
    args=p.parse_args()
    forbidden=previous()
    for path in args.old_proxy:
        forbidden.update(normalized(r["text"]) for r in json.loads(path.read_text()))
    src=args.nutcha.read_bytes();lines=src.decode("utf-8").splitlines()
    by={"news_short":[],"news_long":[]}
    for n,line in enumerate(lines,1):
        parsed=parse_line(line)
        if parsed is None:continue
        text,parts,category=parsed
        if normalized(text) in forbidden:continue
        by[category].append((digest(f"{SEED}:{n}:{text}"),n,text,parts))
    selected=[]
    for cat,pool in by.items():
        seen=set(forbidden)
        for _,n,text,parts in sorted(pool):
            key=normalized(text)
            if key in seen:continue
            seen.add(key)
            selected.append({"id":f"nutcha-line-{n}","category":cat,"text":text,
                "syllables":parts,"source_line":n,"sha256":digest(text)})
            if sum(r["category"]==cat for r in selected)==100:break
    assert len(selected)==200 and len({normalized(r["text"]) for r in selected})==200
    assert all("".join(r["syllables"])==r["text"] for r in selected)
    args.output.write_text(json.dumps(selected,ensure_ascii=False,indent=2)+"\n")
    args.manifest.write_text(json.dumps({
        "source_repo":"https://github.com/PyThaiNLP/Han-solo",
        "source_revision":"03cfd0155e9a2c90421bc1354976aa0cf313e05f",
        "source_path":"data_nutcha/data.txt",
        "source_sha256":hashlib.sha256(src).hexdigest(),
        "old_proxy_revision":"426d2eb1eef6e0e7664f8a6b02ad814b7233c528",
        "seed":SEED,"eligible":{k:len(v) for k,v in by.items()},
        "samples":[{k:r[k] for k in ("id","category","source_line","sha256")} for r in selected]
    },indent=2)+"\n")
    print(Counter(r["category"] for r in selected))
if __name__=="__main__":main()
