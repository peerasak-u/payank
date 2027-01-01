import pathlib,os,json,numpy as np
P=pathlib.Path(__file__).resolve().parent;R=pathlib.Path(os.environ.get('PAYANK_WORKDIR',str(pathlib.Path.cwd())));T=pathlib.Path(os.environ['T50_WORKDIR'])
x=np.memmap(P/'pseudo-features-private.u32',dtype='<u4',mode='r').reshape(-1,84);s0=np.memmap(P/'pseudo-t25-private.bin',dtype='<u4',mode='r').reshape(-1,3);L=np.memmap(P/'pseudo-latte-private.f32',dtype='<f4',mode='r').reshape(-1,3);assert np.array_equal(x[:,:2],s0[:,:2])and len(x)==len(L)
s=s0[:,2].copy().view('<f4');k=json.load(open(T/'target-aggregate.json'))['scaleTeacherToT25'];short=np.clip(L[:,1]*k,-10,10);long=np.clip(L[:,0]*k,-10,10);sn=np.asarray([r['source']for r in map(json.loads,open(P/'pseudo-private.jsonl'))],dtype=object)[x[:,0]];srcWeight=np.where(sn=='pseudo-wiki-repaired',.35,.15).astype(np.float32);ext=short*(1-srcWeight)+long*srcWeight
# Each pseudo row has no hard target. Same teacher mixture as existing hard variants.
targets={'short-mix':.5*s+.5*short,'source-aware':.35*s+.65*ext}
base=json.load(open(R/'arena-t25-nodict-contrast/package/base/result.json'));sig=lambda z:1/(1+np.exp(-np.clip(z,-20,20)));a=sig(s)
for name,v in targets.items():
 v=np.clip(v,-10,10);b=sig(v);weight=.15+2*a*(1-a)+2*b*(1-b);raw=(v+.6-base['bias'])/base['scale']
 for mul in [.5,1.5]:
  f=P/(name+'-pseudo'+str(mul)+'-private.f32');f.write_bytes((T/(name+'-private.f32')).read_bytes())
  with open(f,'ab')as g: g.write(np.column_stack([raw,weight*mul]).astype('<f4').tobytes())
print('aligned pseudo',len(x))
