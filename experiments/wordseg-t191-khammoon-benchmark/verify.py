import json, pathlib, hashlib, statistics
r=json.load(open('official-aggregate.json'));root=pathlib.Path('/tmp/payank-next/verification/benchmark')
expected=json.load(open(root/'results/expected.json'));checks=json.load(open(root/'checksums.json'))
x=expected['word_f1']['khammoon-0.1.0'];y=expected['boundary_f1_sets']['khammoon-0.1.0']
assert sum(s['rows'] for s in r['sets'].values())==40073
diff={}
for k,s in r['sets'].items():
 assert s['sourceSHA256']==checks[k+'.jsonl']
 diff[k]={'wordF1DeltaFromPublished':s['wordF1']-x[k],'boundaryF1DeltaFromPublished':s['boundaryF1']-y[k]}
 assert abs(diff[k]['wordF1DeltaFromPublished'])<0.000051
 assert abs(diff[k]['boundaryF1DeltaFromPublished'])<0.000051
a=expected['averages']['khammoon-0.1.0']['avg7'];b=y['avg7']
assert abs(r['wordF1']-a)<0.000051 and abs(r['boundaryF1']-b)<0.000051
models={}
w=pathlib.Path('..')
for name,path,sub in [('T131','payank-t131-corrected-qat-dropPairs','zeroBase-ep2'),('T171','payank-t171-domain-distill','old6101-ep2')]:
 j=json.load(open(w/path/'official-aggregate.json'));s=j['arms'][sub] if name=='T131' else j['candidate'];s['rawBytes']=60219 if name=='T131' else 54409
 models[name]={'rawBytes':s['rawBytes'],'wordF1':s['wordF1'],'boundaryF1':s['boundaryF1'],'sets':{k:{m:o[m] for m in ('wordF1','boundaryF1')} for k,o in s['sets'].items()}}
models['Khammoon']={'rawBytes':json.load(open('size-aggregate.json'))['minimalOnnxRuntimeBytesExcludingDependencies'],'wordF1':r['wordF1'],'boundaryF1':r['boundaryF1'],'sets':{k:{m:o[m] for m in ('wordF1','boundaryF1')} for k,o in r['sets'].items()}}
for s in models.values():
 s['wordF1NoKhm']=statistics.mean(v['wordF1'] for k,v in s['sets'].items() if k!='khm')
 s['wordF1NoKhmNoBest']=statistics.mean(v['wordF1'] for k,v in s['sets'].items() if k not in ('khm','bestdd'))
 s['wordF1FourCommercial']=statistics.mean(v['wordF1'] for k,v in s['sets'].items() if k in ('tud','pud','ws160','vistec'))
for m in ('T131','T171'):
 models[m]['packageSizeRatioKhammoonToPayank']=models['Khammoon']['rawBytes']/models[m]['rawBytes']
 models[m]['wordDeltaKhammoon']=models['Khammoon']['wordF1']-models[m]['wordF1']
res={'reproduction':diff,'publishedAggregate':{'wordF1':a,'boundaryF1':b},'models':models}
pathlib.Path('comparison-aggregate.json').write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2))
