"""Independent unlabeled source, never the benchmark. Save page indices and source URLs."""
import concurrent.futures as cf, urllib.request, json, random, pathlib, re, hashlib
root=pathlib.Path(__file__).parent; out=root/'data';out.mkdir(exist_ok=True)
rng=random.Random(290833)
# Deterministic evenly sampled nonoverlapping pages from the Thai Wikipedia 2023-11-01 split.
expected_path=out/'wiki-source.json'
expected=json.loads(expected_path.read_text()) if expected_path.exists() else None
offsets=[o//100 for o in expected['retrieved_offsets']] if expected else sorted(rng.sample(range(0,1597),32))
def fetch(page):
    offset=page*100
    url=f'https://datasets-server.huggingface.co/rows?dataset=wikimedia%2Fwikipedia&config=20231101.th&split=train&offset={offset}&length=100'
    for i in range(3):
        try:
            with urllib.request.urlopen(url,timeout=60) as r: d=json.load(r)
            return offset,d['rows']
        except Exception as e:
            if i==2: print('failed',offset,str(e),flush=True);return offset,[]
pages=list(cf.ThreadPoolExecutor(max_workers=8).map(fetch,offsets))
rows=[]; docs=[]; seen=set(); rng=random.Random(8117)
for offset,p in pages:
    for rec in p:
        doc=rec['row'];text=doc['text']; sentences=[]
        for s in re.split(r'[\r\n]+',text):
            # split at whitespace or punctuation to keep contiguous runs <= 180 chars
            for p in re.split(r'(?<=[.!?])\s+|\s{2,}',s):
                p=p.strip()
                if 25<=len(p)<=180 and sum('ก'<=c<='๎' for c in p)/len(p)>.85:
                    sentences.append(p)
        rng.shuffle(sentences)
        if sentences: docs.append({'id':doc['id'],'url':doc['url'],'row_idx':rec['row_idx']})
        for s in sentences[:12]:
            if s in seen:continue
            seen.add(s);rows.append({'text':s,'doc':doc['id']})
rng.shuffle(rows);rows=rows[:30000]
p=out/'wiki.jsonl';p.write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n' for x in rows))
meta={'dataset':'https://huggingface.co/datasets/wikimedia/wikipedia','config':'20231101.th','license':'CC BY-SA 3.0 per dataset card; raw text not shipped','requested_offsets':[x*100 for x in offsets],'retrieved_offsets':[o for o,p in pages if p],'documents':docs,'lines':len(rows),'characters':sum(len(x['text']) for x in rows),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
if expected:
    assert meta['sha256']==expected['sha256'], 'Source changed or a page could not be recovered; refusing different training data'
else:
    expected_path.write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print({k:v for k,v in meta.items() if k!='documents'},flush=True)
