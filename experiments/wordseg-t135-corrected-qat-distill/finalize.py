import pathlib,json,hashlib
P=pathlib.Path.cwd()
x=json.loads((P/'fit-before-pack.json').read_text());t=json.loads((P/'trim-aggregate.json').read_text())['models'];p=json.loads((P/'pack-aggregate.json').read_text())['models']
for a in x['arms']:
 id=a['id'];a['packedBytes']=p[id]['packedPackageBytes'];a['trimmedBytes']=t[id]['trimmedPackageBytes'];a['fitsCap']=t[id]['trimmedPackageBytes']<=60219
 a['trimmedFiles']={str(f.relative_to(P/'trimmed'/id)):hashlib.sha256(f.read_bytes()).hexdigest()for f in (P/'trimmed'/id).rglob('*')if f.is_file()}
 a['fitDeltaPP']=100*(a['objective']-x['control']['objective'])
a=x['arms'];groups={}
for r in a:
 k=r['id'].split('-')[0]
 if k not in groups or r['objective']>groups[k]['objective']:groups[k]=r
best=max(a,key=lambda r:r['objective']);eligible=[r for r in a if r['fitsCap']];bestCap=max(eligible,key=lambda r:r['objective']);bestOlder=max((r for r in a if r['trimmedBytes']<=67725),key=lambda r:r['objective'])
allr=a+[x['control'],x['reference']];frontier=[]
for r in allr:
 if not any(q['objective']>=r['objective'] and q['trimmedBytes']<=r['trimmedBytes'] and (q['objective']>r['objective'] or q['trimmedBytes']<r['trimmedBytes'])for q in allr):frontier.append(r['id'])
x.update(selected=[r['id']for r in groups.values()],best=best['id'],bestWithin60219Bytes=bestCap['id'],bestWithin67725Bytes=bestOlder['id'],pareto=frontier,selectionScope='Predeclared best per arm, best unrestricted fit, and best fit among all checkpoints within 60219 bytes trimmed rANS package. Candidate thresholds selected on same frozen fit only. No held/official.')
(P/'frozen-fit.json').write_text(json.dumps(x,indent=2)+'\n')
small=lambda r:{k:r.get(k)for k in ['id','objective','fitDeltaPP','rawBytes','packedBytes','trimmedBytes','threshold','fitsCap']}
s={'scope':x['selectionScope'],'control':small(x['control']),'controlFixedThreshold':x['control']['threshold'],'controlSameGrid':x['control']['recalibratedFit'],'best':small(best),'bestWithin60219Bytes':small(bestCap),'bestWithin67725Bytes':small(bestOlder),'reference':small(x['reference']),'bestByArm':{k:small(v)for k,v in groups.items()},'pareto':[small(r)for r in allr if r['id']in frontier]}
(P/'analysis-aggregate.json').write_text(json.dumps(s,indent=2)+'\n');print(json.dumps(s,indent=2))
