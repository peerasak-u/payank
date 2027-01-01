import json,pathlib,statistics
P=pathlib.Path.cwd()
def get(kind):
 x=json.load(open(P/(kind+'-frozen-fit.json')))['groups'];o={}
 for k,a in x.items():
  o[k]={'id':a['id'],'objective':a['objective'],'old':a['scores']['old']['objective'],'fresh':a['fresh'],'threshold':a['threshold'],'bytes':a['rawBytes'],'cohorts':{key:v['objective'] for key,v in a['scores'].items()}}
 ctrl=o['control']['objective']
 for k in o:o[k]['deltaPoints']=100*(o[k]['objective']-ctrl)
 return o
f,s=get('float'),get('student')
for k,a in s.items():
 a['ransBytes']=json.load(open('pack-aggregate.json'))['models'][a['id']]['packedPackageBytes']
by={}
for kind,o in [('float',f),('student',s)]:
 by[kind]={'control':100*o['control']['objective'],'cohorts':{}}
 for cohort in ['t88','t92','t98','t99']:
  vals=[o[cohort+'-'+str(i)] for i in [1,2]]
  by[kind]['cohorts'][cohort]={'fitMeanPct':100*statistics.mean(a['objective'] for a in vals),'deltaPointsMean':statistics.mean(a['deltaPoints'] for a in vals),'deltaPointsRange':[min(a['deltaPoints'] for a in vals),max(a['deltaPoints'] for a in vals)],'fitReplicatesPct':[100*a['objective'] for a in vals],'bothGain':all(a['deltaPoints']>0 for a in vals),'meanRansBytes':statistics.mean(a['ransBytes'] for a in vals) if kind=='student' else None}
out={'scope':'Counterfactual matched supervision package effects: 2 predeclared sample seeds, same v7 base and +8000 per cohort, fixed optimizer seed; inference scores are fit-only model/threshold selection; no held or official. Different source mix, length, coverage and annotation masks remain confounds, no individual causal factor isolated.','float':f,'student':s,'summary':by}
(P/'ablation-aggregate.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(by,indent=2))
