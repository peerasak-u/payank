"""Prospective raw-only length-stratified frozen sample; no label or model access."""
import json,hashlib,pathlib,collections,re,unicodedata
P=pathlib.Path(__file__).resolve().parent
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
norm=lambda s:re.sub(r'\s+','',unicodedata.normalize('NFC',s))
b=lambda s:'5–9' if len(norm(s))<10 else '10–19' if len(norm(s))<20 else '20+'
source=P/'eligible-raw-map-private.json'; old=json.loads((P/'eligibility-aggregate.json').read_text())
assert hashlib.sha256(source.read_bytes()).hexdigest()==old['rawMapSHA256']
m=json.loads(source.read_text());groups=collections.defaultdict(list)
for k,r in m.items():groups[b(r['text'])].append((k,r))
n=500
# Largest remainder allocation proportional to RAW length-band counts.
target={k:n*len(v)//len(m)for k,v in groups.items()}
res=n-sum(target.values())
for k in sorted(groups,key=lambda k:(-(n*len(groups[k])%len(m)),k))[:res]:target[k]+=1
selected={}
for k in sorted(groups):
 arr=sorted(groups[k],key=lambda z:H('T187-prospective-sample-v1:'+z[0]+':'+z[1]['textSha256']))
 selected.update(arr[:target[k]])
selected=dict(sorted(selected.items()))
assert len(selected)==500
(P/'raw-map-private.json').write_text(json.dumps(selected,ensure_ascii=False))
licensefile=P/'LICENSE.wongnai';o={k:v for k,v in old.items()if k!='rawMapSHA256'};o.update({'eligiblePoolSHA256':old['rawMapSHA256'],'eligiblePoolAfterReferenceAndWithinNearDedup':len(m),'keptRows':len(selected),'sampleHashSeed':'T187-prospective-sample-v1','sampleSelection':'proportional raw normalized length bands, largest-remainder allocation; deterministic SHA256 sort; no labels or prediction outputs; original query line preserved.', 'sampleRawLengthBands':target,'mapSHA256':hashlib.sha256((P/'raw-map-private.json').read_bytes()).hexdigest(),'license':{'id':'LGPL-3.0','source':'https://github.com/wongnai/wongnai-corpus/blob/113ad2962374fa3274eeed7e4aa74540472e3bd5/LICENSE','sha256':hashlib.sha256(licensefile.read_bytes()).hexdigest(),'usagePermission':'The official repository README expressly recommends evaluation with human-judged search labels. The pinned repository tree consists exclusively of dataset files and README/license; no code-only restriction or alternate license.'},'prospectiveCandidatePolicy':'T131, T171, T176 and preselected T184 seed6101 only; no T185/T188 rerank. STOP before accessing gold segmentation; evaluation requires parent freeze of exact artifact identities/hashes.'})
(P/'freeze-aggregate.json').write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in o.items()if k!='referenceHashes'},ensure_ascii=False,indent=2))
