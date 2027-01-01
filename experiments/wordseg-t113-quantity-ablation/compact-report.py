import pathlib,json
P=pathlib.Path.cwd();q=json.loads((P/'quantity-aggregate.json').read_text());z=json.loads((P/'pack-aggregate.json').read_text());f=json.loads((P/'float-frozen-fit.json').read_text());s=json.loads((P/'student-frozen-fit.json').read_text())
for k,v in q['arms'].items():
 v['studentLosslessPackageBytes']=z['models'][v['student']['id']]['packedPackageBytes']
 # Fixed thresholds/checkpoint to separately demonstrate equal-hyperparameter trend regardless fit calibration.
 def fixed(d,t):return next(x['objective']for x in next(a['thresholdGrid']for a in d['arms']if a['id']==t) if x['threshold']==0)
 v['floatEp8Threshold0']=fixed(f,k+'-ep8');v['studentMixEp0Threshold0']=fixed(s,k+'-student-mix-ep0')
(P/'quantity-aggregate.json').write_text(json.dumps(q,indent=2)+'\n')
for k,v in q['arms'].items():print(k,v['uniqueAdded'],v['totalUpdates'],round(100*v['float']['objective'],5),round(100*v['student']['objective'],5),v['studentLosslessPackageBytes'],round(100*v['floatEp8Threshold0'],5),round(100*v['studentMixEp0Threshold0'],5))
