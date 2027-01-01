import json,pathlib
P=pathlib.Path.cwd()
def load(p):return json.load(open(P/p))
def summar(name,stage):
 f=load(name);a=f['arms'];selected=[z for z in a if z['id']in f['selected']]
 bs={k:next(x for x in sorted(selected,key=lambda v:-v['objective'])if x['id'].startswith(k+'-'))for k in ['active','random']}
 act,ran=bs['active'],bs['random'];paired=[]
 for x in a:
  if not x['id'].startswith('active-'):continue
  y=next(z for z in a if z['id']=='random-'+x['id'].split('-',1)[1]);xg={g['threshold']:g for g in x['grid']};yg={g['threshold']:g for g in y['grid']}
  paired.append({'recipe':x['id'].split('-',1)[1],'independentlySelectedThresholdDeltaPP':100*(x['objective']-y['objective']),'fixedThresholdDeltaPP':{str(th):100*(xg[th]['objective']-yg[th]['objective'])for th in xg}})
 o={'bestPerArm':{k:{'id':z['id'],'objective':z['objective'],'threshold':z['threshold'],'rawBytes':z['rawBytes'],'old':z['scores']['old']['objective'],'fresh':z['fresh']}for k,z in bs.items()},'activeMinusRandomPP':100*(act['objective']-ran['objective']),'oldDeltaPP':100*(act['scores']['old']['objective']-ran['scores']['old']['objective']),'freshDeltaPP':100*(act['fresh']-ran['fresh']),'frozenControl':{'id':f['control']['id'],'objective':f['control']['objective'],'rawBytes':f['control']['rawBytes'],'threshold':f['control']['threshold'],'old':f['control']['scores']['old']['objective'],'fresh':f['control']['fresh']},'pairedCandidates':paired,'byCohortPP':{k:100*(v['objective']-ran['scores'][k]['objective'])for k,v in act['scores'].items()}}
 if stage=='student':
  tr=load('trim-aggregate.json')
  for k,z in bs.items():o['bestPerArm'][k]['diskBytes']=tr['models'][z['id']]['trimmedPackageBytes']
  for k,z in bs.items():o[k+'DeltaFromFrozenControlPP']=100*(z['objective']-f['control']['objective'])
 return o
x={'scope':'T126 matched active vs random addition fit only, old and eleven equal fresh cohorts include T109. Exact whole-row count and trusted position budget by stratum. Hard-S ep8 teacher + identical mixed/teacher 2bit. Fixed-threshold/checkpoint contrasts included. No official or held. Different labels/text/content within matched strata are treatment composition; active selection biased, not randomized intervention.','match':load('match-aggregate.json'),'teacher':summar('teacher-fit.json','teacher'),'student':summar('frozen-fit.json','student')}
(P/'analysis-aggregate.json').write_text(json.dumps(x,indent=2)+'\n');print(json.dumps({'teacher':x['teacher']['bestPerArm'],'student':x['student']['bestPerArm'],'teacherDeltaPP':x['teacher']['activeMinusRandomPP'],'studentDeltaPP':x['student']['activeMinusRandomPP'],'T117Control':x['student']['frozenControl']}))
