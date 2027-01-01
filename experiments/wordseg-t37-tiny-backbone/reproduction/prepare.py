import os,numpy as np, pathlib,json,hashlib,collections
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));C=pathlib.Path(os.environ['PAYANK_FEATURE_CACHE'])
part=json.load(open(R/'arena-t26-lexical-dropout/partition-private.json'));corpus=R/'quality-t23-refine/train.jsonl';assert hashlib.sha256(corpus.read_bytes()).hexdigest()=='38e14d3ec25dd44a57d5eff349536979425752e33c1de85dedb75b1bcbe7b9d2';rows=[json.loads(l)for l in corpus.open()]
a=np.memmap(P/'teacher-private.bin',dtype='<u4',mode='r').reshape(-1,3); x=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);assert np.array_equal(a[:,:2],x[:,:2]);assert set(np.unique(x[:,0])).issubset(part['train'])
source=sorted(set(r['source']for r in rows));sid={s:i for i,s in enumerate(source)};si=np.array([sid[r['source']]for r in rows]);w=np.array([float(r.get('weight',1))for r in rows],np.float32)
rev=np.array([r.get('qualityReviewed',False)or r['source'].startswith('authored-')or 'reviewed' in r['source']for r in rows])
ri=x[:,0];mass=np.bincount(si[ri],weights=w[ri],minlength=len(source));m=np.ones(len(source));pos=mass>0;m[pos]=np.clip((np.median(mass[pos])/mass[pos])**.5,.5,2.5);wt=(w[ri]*m[si[ri]]*np.where(rev[ri],1.15,.8)).astype(np.float32);wt*=len(wt)/wt.sum()
score=a[:,2].copy().view('<f4');assert np.isfinite(score).all()
# Teacher margin centered at original T25 cutoff; modest temperature 1.5. Preserve more hard gold influence on reviewed examples.
teacher=1/(1+np.exp(-score/1.5));gold=x[:,2].astype(np.float32);alpha=np.where(rev[ri],.65,.25);target=(alpha*gold+(1-alpha)*teacher).astype(np.float32)
np.column_stack([target,wt]).astype('<f4').tofile(P/'target-private.bin')
o={'rows':len(set(ri)),'positions':len(ri),'reviewedPositions':int(rev[ri].sum()),'weightsMean':float(wt.mean()),'teacherMean':float(teacher.mean()),'hardMean':float(gold.mean()),'softMean':float(target.mean()),'partition':'T26 reserved families absent in student training; previous T25 teacher may have observed them, so not a clean teacher family-holdout. No benchmark data.'};(P/'target-aggregate.json').write_text(json.dumps(o,indent=2));print(o)
