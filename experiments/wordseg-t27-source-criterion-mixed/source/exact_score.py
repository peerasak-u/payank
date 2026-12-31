import subprocess,pathlib,json,hashlib,time,statistics,sys
P=pathlib.Path('.');assert json.load(open(P/'full-official-audit-aggregate.json'))['train']['exact']==0
a=json.load(open(P/'full-official-audit-aggregate.json'));assert all(a[k]['exact']==0 and a[k]['containedFullRowMin32']==0 for k in ['train','fit_and_held','pseudo'])
sys.path.insert(0,str((P/'../../verification/benchmark').resolve()))
from thaiws import word_counts,boundary_counts,f1,load_set
out={};w=[];b=[];n=0
for name in ['tud','pud','ws160','vistec','bestdd','orchidndd','khm']:
 start=time.monotonic();raw=subprocess.check_output(['node','exact_score.mjs',name]);elapsed=time.monotonic()-start
 rows=load_set(name);pred=[json.loads(l) for l in raw.splitlines() if l.strip()]
 assert len(rows)==len(pred)
 w.append(float(f1(word_counts(rows,pred).sum(0))));b.append(float(f1(boundary_counts(rows,pred).sum(0))))
 n+=len(rows);out[name]={'lines':len(rows),'ms':elapsed*1000,'sha256':hashlib.sha256(raw).hexdigest()}
 print(name,'completed',len(rows),flush=True)
 del pred,raw,rows
assert n==40073
(P/'full-official-exact.json').write_text(json.dumps(out,indent=2))
cfg=json.load(open(P/'full-package-frozen.json'))
agg={'wordF1Unrounded':statistics.mean(w),'boundaryF1Unrounded':statistics.mean(b),'lines':n,'sets':len(w),'rawBytes':cfg['bytes'],'actualStandaloneJS':True,'auditZero':True}
(P/'full-official-aggregate.json').write_text(json.dumps(agg,indent=2));print(agg,flush=True)
