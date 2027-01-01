import pathlib,json,os,numpy as np
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));C=pathlib.Path(os.environ['PAYANK_FEATURE_CACHE']);T=pathlib.Path(os.environ['T50_WORKDIR']);J=pathlib.Path(os.environ['T37_WORKDIR']);B=pathlib.Path(os.environ['T52_WORKDIR'])
part=json.load(open(R/'arena-t35-grammar-boundary-encoder/partition-private.json'));x=np.memmap(C/'train.u32',dtype='<u4',mode='r').reshape(-1,84);t=np.memmap(J/'teacher-private.bin',dtype='<u4',mode='r').reshape(-1,3);L=np.memmap(T/'latte-logits-private.f32',dtype='<f4',mode='r').reshape(-1,3);assert np.array_equal(x[:,:2],t[:,:2])
sel=np.isin(x[:,0],part['train']);n=int(sel.sum());assert n==539709
a=np.column_stack([x[sel,:3].astype(np.float32),t[sel,2].copy().view('<f4'),L[sel]]).astype('<f4')
q=np.memmap(B/'pseudo-features-private.u32',dtype='<u4',mode='r').reshape(-1,84);u=np.memmap(B/'pseudo-t25-private.bin',dtype='<u4',mode='r').reshape(-1,3);l=np.memmap(B/'pseudo-latte-private.f32',dtype='<f4',mode='r').reshape(-1,3);assert np.array_equal(q[:,:2],u[:,:2]);offset=40000
b=np.column_stack([q[:,0].astype(np.float32)+offset,q[:,1].astype(np.float32),np.full(len(q),-1,np.float32),u[:,2].copy().view('<f4'),l]).astype('<f4')
with open(P/'targets-private.f32','wb')as f:f.write(a.tobytes());f.write(b.tobytes())
meta={'hardPositions':n,'pseudoPositions':len(q),'trainHardRows':len(part['train']),'pseudoRowOffset':offset,'pseudoRows':2724,'teacherScale':json.load(open(T/'target-aggregate.json'))['scaleTeacherToT25'],'scope':'T35 family-excluded hard subset plus audited T52 nonbenchmark raw text; both teacher streams aligned.'};(P/'target-aggregate.json').write_text(json.dumps(meta,indent=2));print(meta)
