import numpy as np,json,pathlib,hashlib,shutil
D=pathlib.Path('../T345-rounded-full-soup');S=pathlib.Path('../T359-structural-contrast-author');T=pathlib.Path('../T363-fixed-budget-contrast')
sha=lambda f:hashlib.sha256(pathlib.Path(f).read_bytes()).hexdigest()
freeze=json.load(open(D/'candidate-freeze-private.json'))
for f,h in freeze['fileHashes'].items():assert sha(D/f)==h
m=np.memmap(D/'full-train-private.u32',dtype='<u4',mode='r').reshape(-1,43)
old=np.memmap('../rebuild/trusted-features-private.u32',dtype='<u4',mode='r').reshape(-1,43)
assert len(old)==324916 and len(m)==359555 and np.array_equal(m[:len(old)],old)
suffix=np.array(m[len(old):]);assert len(suffix)==34639
x=np.fromfile(S/'partial-positions-private.u32',dtype='<u4').reshape(-1,43)
c=json.load(open(S/'consensus-aggregate.json'));assert c['gate'] and len(x)==1572==c['kept'] and np.array_equal(x[:,0],x[:,1])
rng=np.random.default_rng(36301);slots=np.zeros(len(x),dtype=np.int64)
for a in (0,1):
 ix=np.flatnonzero(x[:,0]==a);cand=np.flatnonzero(suffix[:,0]==a);slots[ix]=np.sort(rng.choice(cand,len(ix),replace=False))
assert len(np.unique(slots))==len(x) and np.array_equal(suffix[slots,:2],x[:,:2])
mat=np.array(m);mat[len(old)+slots]=x
assert np.array_equal(mat[:len(old)],old) and np.array_equal(mat[:,:2],m[:,:2])
keep=np.ones(len(m),dtype=bool);keep[len(old)+slots]=False
assert np.array_equal(mat[keep],m[keep]) and np.array_equal(mat[len(old)+slots],x)
for k in range(3):
 fm=np.memmap(T/f'replace-f{k}-private.u32',dtype='<u4',mode='r').reshape(-1,43)
 assert np.array_equal(fm[-34639:],mat[-34639:])
mat.tofile('full-train-private.u32')
for f in ['full-soft-private.f32','full-weights-private.f32']:
 shutil.copyfile(D/f,f);assert sha(D/f)==sha(f)
s=np.memmap('full-soft-private.f32',dtype='<f4',mode='r');w=np.memmap('full-weights-private.f32',dtype='<f4',mode='r')
assert len(s)==len(w)==len(m) and np.array_equal(s[len(old):],mat[len(old):,0])
raw=lambda p:[json.loads(l)for l in open(p,encoding='utf8')if l.strip()]
a=raw(D/'parity-raw-private.jsonl');b=raw(S/'accepted-private.jsonl')
assert len(a)==11706
texts=[r['text']for r in a+b]
assert len(set(texts))==len(texts)
pathlib.Path('parity-raw-private.jsonl').write_text(''.join(json.dumps({'text':t},ensure_ascii=False)+'\n'for t in texts),encoding='utf8')
out={'scope':'Exact T345 frozen full matrix and targets; class-matched T363 suffix replacement, no changes to base or remaining natural slots','fullPositions':len(mat),'basePositions':len(old),'suffixPositions':len(suffix),'replaced':len(x),'replacedCuts':int(x[:,0].sum()),'replacedJoins':int(len(x)-x[:,0].sum()),'allLabelsExact':True,'unchangedRowsExact':True,'allOldPrefixExact':True,'allFoldReplacementSuffixExact':True,'softTargetsByteIdentical':True,'weightsByteIdentical':True,'effectiveChangedRows':int(np.any(suffix[slots]!=x,axis=1).sum()),'rawParityRows':len(texts),'contrastRawRows':len(b)}
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
