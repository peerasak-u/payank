import os,pathlib,json,sys,statistics,subprocess,hashlib,concurrent.futures
D=pathlib.Path(__file__).resolve().parent;root=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));sys.path.insert(0,str(root/'verification/benchmark'))
from thaiws import load_set,word_counts,boundary_counts,f1
f=json.load(open(D/'frozen-fit.json'));fitbest=f['fitBest'];compact=sorted((a for a in f['arms']if a['rawBytes']<=175000),key=lambda a:(-a['objective'],a['rawBytes']))[0]['id'];ids=list(dict.fromkeys([fitbest,compact]));names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm']
def one(a):
 id,n=a;out=subprocess.check_output(['node',str(D/'official-predict.mjs'),id,n]);pred=[json.loads(l)for l in out.splitlines()];rows=load_set(n);assert len(pred)==len(rows);wc=word_counts(rows,pred).sum(0);bc=boundary_counts(rows,pred).sum(0);res={'rows':len(rows),'wordF1':float(f1(wc)),'boundaryF1':float(f1(bc)),'predictionSha256':hashlib.sha256(out).hexdigest()};print(id,n,res['wordF1'],res['boundaryF1'],flush=True);return id,n,res
r={x:{}for x in ids}
with concurrent.futures.ThreadPoolExecutor(max_workers=3)as ex:
 for a in concurrent.futures.as_completed([ex.submit(one,(id,n))for n in names for id in ids]):
  i,n,v=a.result();r[i][n]=v
result={'scope':'Highest independent-fit objective overall and under 175KB tier (no arm qualified original 0.5pp margin); all thresholds frozen before official, inherited original T25 data audit, no official-based selection or tuning.','baseline':{'wordF1':80.6304283654789,'boundaryF1':90.61688412051602,'rawBytes':1252981},'arms':{}}
for i,a in r.items():
 assert sum(x['rows']for x in a.values())==40073
 result['arms'][i]={'wordF1':statistics.mean(x['wordF1']for x in a.values()),'boundaryF1':statistics.mean(x['boundaryF1']for x in a.values()),'rawBytes':next(x['rawBytes']for x in f['arms']if x['id']==i),'sets':a}
(D/'official-aggregate.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result),flush=True)
