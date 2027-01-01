import os,pathlib,json,sys,statistics,subprocess,hashlib,concurrent.futures
D=pathlib.Path(__file__).resolve().parent;root=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));sys.path.insert(0,str(root/'verification/benchmark'))
from thaiws import load_set,word_counts,boundary_counts,f1
f=json.load(open(D/'frozen-fit.json'));ids=[max([a for a in f['arms'] if a['id'] in f['selected'] and ('-b'+str(bits)+'-') in a['id']],key=lambda a:a['objective'])['id']for bits in [16,18,20]];names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm']
def one(a):
 id,n=a;out=subprocess.check_output(['node',str(D/'official-predict.mjs'),id,n]);pred=[json.loads(l)for l in out.splitlines()];rows=load_set(n);assert len(pred)==len(rows);wc=word_counts(rows,pred).sum(0);bc=boundary_counts(rows,pred).sum(0);res={'rows':len(rows),'wordF1':float(f1(wc)),'boundaryF1':float(f1(bc)),'predictionSha256':hashlib.sha256(out).hexdigest()};print(id,n,res['wordF1'],res['boundaryF1'],flush=True);return id,n,res
r={x:{}for x in ids}
with concurrent.futures.ThreadPoolExecutor(max_workers=3)as ex:
 for a in concurrent.futures.as_completed([ex.submit(one,(id,n))for n in names for id in ids]):
  i,n,v=a.result();r[i][n]=v
result={'scope':'T102 raw diversity clean-v10 exact-zero 2bit clean-only distillation; best frozen fit per size. No external teacher or old weak labels. No external teacher, no official tuning.','baseline':{'wordF1':80.23043665709936,'boundaryF1':90.45384999499659,'rawBytes':291709},'arms':{}}
for i,a in r.items():
 assert sum(x['rows']for x in a.values())==40073
 result['arms'][i]={'wordF1':statistics.mean(x['wordF1']for x in a.values()),'boundaryF1':statistics.mean(x['boundaryF1']for x in a.values()),'rawBytes':next(x['rawBytes']for x in f['arms']if x['id']==i),'sets':a}
(D/'official-aggregate.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result),flush=True)
