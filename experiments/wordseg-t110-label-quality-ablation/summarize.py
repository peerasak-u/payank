import pathlib,json
P=pathlib.Path.cwd()
def read(p):return json.load(open(P/p))
def best(x,reg):return next(a for a in x['arms']if a['id']==x['best'][reg])
def summaries(name):
 x=read(name);c=best(x,'clean');w=best(x,'weak')
 out={'selected':{'clean':c['id'],'weak':w['id'],'cleanThreshold':c['threshold'],'weakThreshold':w['threshold'],'cleanObjective':c['objective'],'weakObjective':w['objective'],'deltaPP':100*(c['objective']-w['objective']),'oldDeltaPP':100*(c['scores']['old']['objective']-w['scores']['old']['objective']),'freshDeltaPP':100*(c['fresh']-w['fresh']),'rawBytes':{'clean':c['rawBytes'],'weak':w['rawBytes']}},'pairedCandidates':[],'pairedCategoryChanges':{}}
 for a in x['arms']:
  if not a['id'].startswith('clean-'):continue
  b=next(v for v in x['arms'] if v['id']=='weak-'+a['id'][len('clean-'):])
  ca={z['threshold']:z for z in a['grid']};wa={z['threshold']:z for z in b['grid']}
  out['pairedCandidates'].append({'recipe':a['id'][len('clean-'):],'bestClean':a['objective'],'bestWeak':b['objective'],'bestDeltaPP':100*(a['objective']-b['objective']),'fixedThresholdDeltaPP':{str(t):100*(ca[t]['objective']-wa[t]['objective'])for t in ca}})
 for k,v in c['scores'].items():
  z=w['scores'][k];out['pairedCategoryChanges'][k]={'cleanObjective':v['objective'],'weakObjective':z['objective'],'deltaPP':100*(v['objective']-z['objective']),'byCategory':{cat:{n:a[n]-z['byCategory'][cat][n] for n in ['falseCut','missingCut','oovMatched']}for cat,a in v['byCategory'].items()}}
 return out
x={'scope':'Fit-only matched-label causal contrast. Metrics in percentage points where indicated. All other training settings held fixed; best thresholds/epochs fit-selected under identical grids and matched recipe sensitivity shown. No official or held. Label-quality effect only on exact 981 T98 rows with verified cached positions; masks and all v9 positions identical. No general effect claim about other weak labels.','matched':read('matched-aggregate.json'),'teacher':summaries('teacher-frozen-fit.json'),'student':summaries('frozen-fit.json')}
(P/'causal-aggregate.json').write_text(json.dumps(x,indent=2)+'\n')
print(json.dumps({k:v['selected']for k,v in x.items() if k in ['teacher','student']}))
