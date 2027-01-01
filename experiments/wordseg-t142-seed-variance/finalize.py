import pathlib,json,hashlib,statistics
P=pathlib.Path.cwd()
x=json.loads((P/'fit-before-pack.json').read_text());t=json.loads((P/'trim-aggregate.json').read_text())['models'];p=json.loads((P/'pack-aggregate.json').read_text())['models']
ref=json.loads((P.parent/'payank-t131-corrected-qat-dropPairs/frozen-fit.json').read_text())
control=next(a for a in ref['arms'] if a['id']=='zeroBase-ep2')
for a in x['arms']:
 id=a['id'];a['packedBytes']=p[id]['packedPackageBytes'];a['trimmedBytes']=t[id]['trimmedPackageBytes'];a['seed']=int(id.split('-ep')[0][4:]);a['epoch']=2
 a['trimmedFiles']={str(f.relative_to(P/'trimmed'/id)):hashlib.sha256(f.read_bytes()).hexdigest()for f in (P/'trimmed'/id).rglob('*')if f.is_file()}
 a['fitDeltaPP']=100*(a['objective']-control['objective'])
 a['fixedControlThresholdFit']=next(g['objective'] for g in a['grid'] if g['threshold']==control['threshold'])
a=x['arms'];base=next(r for r in a if r['seed']==6101)
assert base['objective']==control['objective'] and base['trimmedBytes']==control['trimmedBytes']
assert p[base['id']]['weightSha256']==hashlib.sha256((P.parent/'payank-t131-corrected-qat-dropPairs/final/zeroBase-ep2/weights.bin').read_bytes()).hexdigest()
assert len(a)==4
x.update(selected=[r['id']for r in a],selectionScope='All four predeclared seeds, fixed epoch2, calibrated fit thresholds and fixed control threshold sensitivity; no seed picked for promotion. No held/official.',controlT131=control,controlParity=True)
(P/'frozen-fit.json').write_text(json.dumps(x,indent=2)+'\n')
small=lambda r:{k:r.get(k)for k in ('id','seed','epoch','objective','fitDeltaPP','rawBytes','packedBytes','trimmedBytes','threshold','fresh','fixedControlThresholdFit')} 
def stats(v):
 return dict(mean=statistics.mean(v),sampleSD=statistics.stdev(v),populationSD=statistics.pstdev(v),min=min(v),max=max(v),range=max(v)-min(v))
s={'scope':x['selectionScope'],'controlParity':True,'all':[small(r)for r in a],
 'fitPercent':stats([100*r['objective']for r in a]),'fixedControlThresholdPercent':stats([100*r['fixedControlThresholdFit']for r in a]),'oldFitPercent':stats([100*r['scores']['old']['objective']for r in a]),'freshFitPercent':stats([100*r['fresh']for r in a]),'trimmedPackageBytes':stats([r['trimmedBytes']for r in a])}
(P/'analysis-aggregate.json').write_text(json.dumps(s,indent=2)+'\n');print(json.dumps(s,indent=2))
