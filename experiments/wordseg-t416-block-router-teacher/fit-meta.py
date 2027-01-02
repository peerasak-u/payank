import json,numpy as np,pathlib,collections
r=json.load(open('meta-support-aggregate.json'));assert r['pass']
out=[];checks=[]
for j in range(3):
 a=[json.loads(s) for s in open(f'meta-s{j}-private.jsonl')];X=np.array([q['f'] for q in a],np.float64);Y=np.array([q['y'] for q in a],np.float64);root=[q['root'] for q in a];cnt=collections.Counter(root);W=np.array([1/cnt[q]/len(cnt) for q in root]);assert abs(W.sum()-1)<1e-10 and X.shape[1]==26 and Y.shape[1]==4
 A=X.T@(X*W[:,None])+np.diag([0]+[.01]*25);B=X.T@(Y*W[:,None]);C=np.linalg.solve(A,B).T;err=np.max(np.abs(A@C.T-B));assert err<1e-10 and np.isfinite(C).all();C32=C.astype(np.float32).astype(float);p=X@C32.T
 # independent fixture parity data 32 rows (private because actual calibration features)
 fixture=[{'f':x.tolist(),'expected':z.tolist()} for x,z in zip(X[:32],p[:32])];pathlib.Path(f'meta-s{j}-fixture-private.json').write_text(json.dumps(fixture));pathlib.Path(f'meta-s{j}-coef-private.json').write_text(json.dumps(C32.tolist()));checks.append({'source':j,'blocks':len(a),'roots':len(cnt),'normalEquationMaxResidual':float(err),'condition':float(np.linalg.cond(A)),'FP32CastMax':float(np.max(np.abs(C32-C)))})
pathlib.Path('meta-fit-aggregate.json').write_text(json.dumps({'checks':checks,'pass':True,'ridge':.01,'features':26,'heads':4},indent=2)+'\n');print(json.dumps(checks))
