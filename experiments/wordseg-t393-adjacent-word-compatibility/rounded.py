import numpy as np,pathlib,json,hashlib
P=pathlib.Path('.');N=pathlib.Path('../T341-combined-natural-nested');S=pathlib.Path('../T342-seed-soup')
oldlev=np.asarray([-127,-80,-48,-24,0,16,32,64],dtype=np.int16)
def dense(stem):
 raw=np.fromfile(str(stem)+'.bin',dtype=np.uint8);cfg=json.load(open(str(stem)+'.json'));assert len(raw)==8+(1<<20) and raw[8:].max()<8 and np.array_equal(raw[:8].view(np.int8),oldlev) and cfg['bits']==20 and cfg['threshold']==0
 return oldlev[raw[8:]],cfg
def round_pair(values,cfgs):
 assert cfgs[0]['scale']==cfgs[1]['scale']
 sums=values[0]+values[1];levels,symbols=np.unique(sums,return_inverse=True)
 table={int(v):min(range(8),key=lambda i:(abs(int(v)-2*int(oldlev[i])),abs(int(oldlev[i])),int(oldlev[i])))for v in levels}
 codes=np.asarray([table[int(v)]for v in levels],dtype=np.uint8)[symbols]
 return oldlev[codes].astype('i1'),{'scale':cfgs[0]['scale'],'bias':(cfgs[0]['bias']+cfgs[1]['bias'])/2,'threshold':-.3}
out=[]
for k in range(3):
 a,c=zip(*(dense(N/f'new-f{k}-s{s}-ep4')for s in (6101,7103)));q,cf=round_pair(a,c)
 assert q.tobytes()==(S/f'rounded-new-f{k}-weights-private.bin').read_bytes() and cf==json.load(open(S/f'rounded-new-f{k}-config.json'))
 a,c=zip(*(dense(P/f'source{k}-s{s}-ep4')for s in (6101,7103)));q,cf=round_pair(a,c)
 for tag,vals,cfg in [('rounded',q,cf),*[(str(s),v.astype('i1'),{'scale':z['scale'],'bias':z['bias'],'threshold':-.3})for s,v,z in zip((6101,7103),a,c)]]:
  vals.tofile(f'source{k}-{tag}-dense-private.bin');json.dump(cfg,open(f'source{k}-{tag}-config.json','w'),separators=(',',':'))
 out.append({'sourceFold':k,'outerRoundedFormulaExact':True,'roundedSourceWeightSHA':hashlib.sha256(q.tobytes()).hexdigest()})
json.dump(out,open('rounded-aggregate.json','w'),indent=2);print(out)
