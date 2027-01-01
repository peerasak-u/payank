"""Train-only multi-teacher blending and source-aware targets; no benchmark or held rows."""
import pathlib,os,json,numpy as np
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));C=pathlib.Path(os.environ['PAYANK_FEATURE_CACHE']);T=pathlib.Path(os.environ['T37_WORKDIR'])
x=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);t=np.memmap(T/'teacher-private.bin',dtype='<u4',mode='r').reshape(-1,3);L=np.memmap(P/'latte-logits-private.f32',dtype='<f4',mode='r').reshape(-1,3);assert np.array_equal(x[:,:2],t[:,:2])and len(L)==len(x)
s=t[:,2].copy().view('<f4');rows=[json.loads(l)for l in open(R/'quality-t23-refine/train.jsonl')];review=np.array([r.get('qualityReviewed',False)or r['source'].startswith('authored-')or 'reviewed'in r['source']for r in rows])[x[:,0]];gold=x[:,2].astype(np.float32);src=np.array([r['source']for r in rows],dtype=object)[x[:,0]]
scale=float(np.median(abs(s))/np.median(abs(L[:,1])));long=np.clip(L[:,0]*scale,-10,10);short=np.clip(L[:,1]*scale,-10,10);minimal=np.clip(L[:,2]*scale,-10,10)
sig=lambda z:1/(1+np.exp(-np.clip(z,-20,20)))
p=sig(s);hard=lambda m,alpha:m+alpha*(gold-sig(m))
ext=(.75*short+.25*long);srcWeight=np.where(src=='wiki',.35,np.where(src=='syntheticNER',.55,.15));srcExt=(1-srcWeight)*short+srcWeight*long;alpha=np.where(review,.2,.65)
agree=(short>=0)==(long>=0);agreeAlpha=np.where(review,.15,np.where(agree,.8,.3))
targets={'control':s,'short-mix':.5*s+.5*short,'long-short':.5*s+.5*ext,'source-aware':hard((1-alpha)*s+alpha*srcExt,np.where(review,.65,.1)),'agreement':hard((1-agreeAlpha)*s+agreeAlpha*ext,np.where(review,.65,.1)),'teacher-short':short}
base=json.load(open(R/'arena-t25-nodict-contrast/package/base/result.json'));threshold=.6
out={'scaleTeacherToT25':scale,'trainPositions':len(x),'reviewedPositions':int(review.sum()),'teacherUnitsSignDisagreement':{'shortLong':int(((short>=0)!=(long>=0)).sum()),'shortMinimal':int(((short>=0)!=(minimal>=0)).sum())},'trainReviewedBoundaryAccuracy':{k:float((((v>=0)==gold)[review]).mean())for k,v in {'T25':s,'LATTE-short':short,'LATTE-long':long,'LATTE-minimal':minimal}.items()},'targets':{}}
for k,v in targets.items():
 v=np.clip(v,-10,10);target=(v+threshold-base['bias'])/base['scale'];q=sig(v);weight=.15+2*p*(1-p)+2*q*(1-q)
 # Same target-weighting across arms; keep teacher uncertainty and original near-cut signal.
 np.column_stack([target,weight]).astype('<f4').tofile(P/(k+'-private.f32'))
 out['targets'][k]={'meanMargin':float(v.mean()),'meanProbability':float(q.mean())}
(P/'target-aggregate.json').write_text(json.dumps(out,indent=2));print(out)
