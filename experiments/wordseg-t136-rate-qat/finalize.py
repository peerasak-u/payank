import pathlib,json,hashlib
P=pathlib.Path.cwd()
x=json.loads((P/'fit-before-pack.json').read_text());t=json.loads((P/'trim-aggregate.json').read_text())['models'];p=json.loads((P/'pack-aggregate.json').read_text())['models']
ref=json.loads((P.parent/'payank-t131-corrected-qat-dropPairs/frozen-fit.json').read_text())
control=next(a for a in ref['arms'] if a['id']=='zeroBase-ep2')
control={**control,'fitDeltaPP':0.0,'epoch':2}
for a in x['arms']:
 id=a['id'];a['packedBytes']=p[id]['packedPackageBytes'];a['trimmedBytes']=t[id]['trimmedPackageBytes'];a['epoch']=int(id.split('-ep')[1]);a['rateArm']=int(id.split('-')[0][4:]);a['fitsCap']=a['trimmedBytes']<=(60219 if a['rateArm']==60 else 67725)
 a['trimmedFiles']={str(f.relative_to(P/'trimmed'/id)):hashlib.sha256(f.read_bytes()).hexdigest()for f in (P/'trimmed'/id).rglob('*')if f.is_file()}
 a['fitDeltaPP']=100*(a['objective']-control['objective'])
a=x['arms'];best=lambda rows:max(rows,key=lambda r:r['objective']) if rows else None
select={}
for cap in [60219,67725]:
 for scope,ok in [('baseline',lambda r:r['epoch']<=8),('extension',lambda r:r['epoch']>8),('all',lambda r:True)]:
  select[f'{cap}-{scope}']=best([r for r in a if r['trimmedBytes']<=cap and ok(r)])
groups={f'rate{arm}':best([r for r in a if r['rateArm']==arm and r['fitsCap']]) for arm in [60,67]}
bestAll=best(a);selected=set(r['id']for r in [*select.values(),*groups.values(),bestAll] if r)
x.update(selected=sorted(selected),best=bestAll['id'],bestWithin60219Bytes=select['60219-all']['id'],bestWithin67725Bytes=select['67725-all']['id'],selectionScope='Predeclared fit only, actual byte cap, baseline and compute extension reported separately. No held/official.',controlT131=control,capSelection={k:v['id']if v else None for k,v in select.items()})
(P/'frozen-fit.json').write_text(json.dumps(x,indent=2)+'\n')
small=lambda r:{k:r.get(k)for k in ('id','epoch','objective','fitDeltaPP','rawBytes','packedBytes','trimmedBytes','threshold','fitsCap','fresh')} if r else None
s={'scope':x['selectionScope'],'control':small(control),'bestByArm':{k:small(v)for k,v in groups.items()},'capSelection':{k:small(v)for k,v in select.items()},'all':[small(r)for r in a]}
(P/'analysis-aggregate.json').write_text(json.dumps(s,indent=2)+'\n');print(json.dumps(s,indent=2))
