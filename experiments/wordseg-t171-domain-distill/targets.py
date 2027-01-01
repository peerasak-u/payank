import numpy as np,pathlib,json,hashlib
P=pathlib.Path.cwd();W=P.parent;p=json.load(open('preregister.json'))
m=W/'payank-t170-social-budget/new-private.u32';assert hashlib.sha256(m.read_bytes()).hexdigest()==p['matrixSHA256'];M=np.memmap(m,dtype='<u4',mode='r').reshape(-1,43);assert len(M)==p['totalPositions'];y=np.asarray(M[:,0],np.float32)
def teacher(w,c,rows):
 raw=np.fromfile(w,dtype=np.uint8);assert len(raw)==65541;lev=raw[:4].view(np.int8).astype(np.int32);q=np.zeros(1<<18,dtype=np.uint8)
 for j in range(4):q[j::4]=(raw[4:-1]>>(j*2))&3
 cfg=json.load(open(c));z=lev[q[rows[:,2:33]&((1<<18)-1)]].sum(axis=1)*cfg['scale']+cfg['bias']-cfg['threshold'];return (1/(1+np.exp(-np.clip(z/2,-30,30)))).astype(np.float32),hashlib.sha256(raw.tobytes()).hexdigest()
n=p['prefixPositions'];a,ha=teacher(W/'payank-t131-corrected-qat-dropPairs/zeroBase-ep2.bin',W/'payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2/result.json',M[:n]);b,hb=teacher(W/'payank-t170-social-budget/social6101-ep2.bin',W/'payank-t170-social-budget/trimmed/social6101-ep2/result.json',M[n:])
old=y.copy();old[:n]=.8*y[:n]+.2*a;dual=old.copy();dual[n:]=.8*y[n:]+.2*b
assert np.array_equal(old[n:],y[n:]) and np.array_equal(dual[:n],old[:n])
for name,t in [('old',old),('dual',dual),('hard',y)]:t.astype('<f4').tofile(P/(name+'-targets-private.f32'))
out={'scope':'Only own train positions and frozen own model logits; no official/held labels or predictions. Hard control same exact matrix; domain teacher selection only during target preparation.','oldTeacherSHA':ha,'socialTeacherSHA':hb,'positions':len(y),'oldPositions':n,'socialPositions':len(y)-n,'oldTeacherAgreement':float(np.mean((a>.5)==(y[:n]>.5))),'socialTeacherAgreement':float(np.mean((b>.5)==(y[n:]>.5))),'targetHashes':{k:hashlib.sha256((P/(k+'-targets-private.f32')).read_bytes()).hexdigest()for k in ['old','dual','hard']}}
(P/'target-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(out)
