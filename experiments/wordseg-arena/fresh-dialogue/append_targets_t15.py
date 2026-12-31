"""Base T12 teacher targets + appended independently reviewed gold only; exact prefix alignment."""
import json,hashlib,pathlib,numpy as np,sys
H=pathlib.Path(__file__).resolve().parent;B=H.parent.parent;T=B/'t12-data';U=B/'t15-active-data'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
kind=sys.argv[1] if len(sys.argv)>1 else 'mixed'
P=B/'arena-distill'/'clean-d3'/'teacher-mix-t12.f16' if kind=='mixed' else B/'arena-distill'/'t13-teacher'/'teacher-t13-t12.f16'
meta=json.load(open(P.with_suffix('.json')));assert meta['targetSha']==sha(P) and meta['studentTrainSha']==sha(T/'train.jsonl') and meta['studentRunsSha']==sha(T/'train.runs.jsonl')
a=list(map(json.loads,(T/'train.jsonl').open()));b=list(map(json.loads,(U/'train.jsonl').open()));assert len(a)==35911 and len(b)==36371 and a==b[:len(a)] and all(r.get('qualityReviewed') for r in b[len(a):])
r=list(map(json.loads,(T/'train.runs.jsonl').open()));s=list(map(json.loads,(U/'train.runs.jsonl').open()));assert r==s[:len(r)] and all(x.get('qualityReviewed') for x in s[len(r):])
for f in ['train.x.bin','train.local.bin','train.y.bin','train.mask.bin','train.length.bin']:
 p=T/f;q=U/f;assert q.read_bytes()[:p.stat().st_size]==p.read_bytes(),f
i=list(map(json.loads,(T/'train.index.jsonl').open()));j=list(map(json.loads,(U/'train.index.jsonl').open()));assert i==j[:len(i)]
z=np.fromfile(P,'<f2').reshape(-1,12);y=np.fromfile(U/'train.y.bin',np.uint8).reshape(-1,12);assert list(z.shape)==meta['shape'];tail=np.where(y[len(z):]>0,6.,-6.).astype('<f2');out=np.concatenate([z,tail]);assert np.array_equal(out[:len(z)],z) and np.isfinite(out).all()
p=H/f'teacher-{kind}-active.f16';out.tofile(p)
r=meta|{'baseStudentTrainSha':meta['studentTrainSha'],'baseTargetSha':meta['targetSha'],'studentTrainSha':sha(U/'train.jsonl'),'studentRunsSha':sha(U/'train.runs.jsonl'),'targetSha':sha(p),'shape':list(out.shape),'newReviewedRows':460,'newHardSyllableSlots':len(tail),'note':'Exact unchanged T12 train-only teacher target prefix; appended460 independently reviewed gold train sentences all hard ±6, no teacher reconstruction of withheld or official.'}
p.with_suffix('.json').write_text(json.dumps(r,indent=2));print({k:r[k] for k in ['shape','targetSha','studentTrainSha','newHardSyllableSlots']})
