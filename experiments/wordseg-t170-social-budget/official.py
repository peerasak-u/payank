import os,pathlib,json,sys,statistics,subprocess,hashlib,concurrent.futures
D=pathlib.Path(__file__).resolve().parent;W=D.parent;root=pathlib.Path(os.environ.get('PAYANK_WORKDIR','./payank-workdir'));sys.path.insert(0,str(root/'verification/benchmark'))
from thaiws import load_set,word_counts,boundary_counts,f1
freeze=json.load(open(D/'official-freeze.json'))
for src,k in [('preregister.json','preregisterSHA256'),('result-aggregate.json','fitSHA256'),('social-held-aggregate.json','heldSHA256')]:assert hashlib.sha256((D/src).read_bytes()).hexdigest()==freeze[k]
with open(D/'official-opened.flag','x')as f:f.write(hashlib.sha256((D/'official-freeze.json').read_bytes()).hexdigest()+'\n')
names=['tud','pud','ws160','vistec','bestdd','orchidndd','khm']
def one(n):
 out=subprocess.check_output(['node',str(D/'official-predict.mjs'),n]);pred=[json.loads(l)for l in out.splitlines()];rows=load_set(n);assert len(pred)==len(rows);wc=word_counts(rows,pred).sum(0);bc=boundary_counts(rows,pred).sum(0);res={'rows':len(rows),'wordF1':float(f1(wc)),'boundaryF1':float(f1(bc)),'predictionSha256':hashlib.sha256(out).hexdigest()};print(n,res['wordF1'],res['boundaryF1'],flush=True);return n,res
with concurrent.futures.ThreadPoolExecutor(max_workers=3)as ex:r=dict(ex.map(one,names))
assert sum(x['rows']for x in r.values())==40073
old=json.load(open(W/'payank-t131-corrected-qat-dropPairs/official-aggregate.json'))['arms']['zeroBase-ep2']
new={'wordF1':statistics.mean(x['wordF1']for x in r.values()),'boundaryF1':statistics.mean(x['boundaryF1']for x in r.values()),'rawBytes':freeze['rawBytes'],'sets':r}
result={'scope':freeze['scope'],'incumbent':{'wordF1':old['wordF1'],'boundaryF1':old['boundaryF1'],'rawBytes':60219},'candidate':new,'deltaWordPP':new['wordF1']-old['wordF1']}
(D/'official-aggregate.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='scope'and k!='candidate'}),flush=True);print('candidate',new['wordF1'],new['boundaryF1'],new['rawBytes'],flush=True)
