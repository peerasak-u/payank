import json,subprocess,concurrent.futures,hashlib,pathlib
p=json.load(open('preregister.json'));g=json.load(open('group-aggregate.json'));assert g['matrixSHA256']==p['matrixSHA256']
groups={x['key']:x['i'] for x in g['groups']}
args=[(groups[k],s,x) for k in p['heldSources'] for s in p['seeds'] for x in [0,1]]
def run(a):return json.loads(subprocess.check_output(['./dro','../payank-t122-active-distill/trusted-features-private.u32','groups-private.u8',*map(str,a)]))
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:rows=list(ex.map(run,args))
pairs=[]
for k in p['heldSources']:
 for s in p['seeds']:
  a,b=[r for r in rows if r['heldGroup']==groups[k] and r['seed']==s]
  pairs.append({'heldSource':k,'seed':s,'controlBoundaryF1':a['boundaryF1'],'droBoundaryF1':b['boundaryF1'],'deltaPP':100*(b['boundaryF1']-a['boundaryF1']),'entropyDeltaB':b['estimatedWeightEntropyBytes']-a['estimatedWeightEntropyBytes']})
out={'scope':p['scope'],'arms':rows,'pairs':pairs,'meanDeltaPP':sum(r['deltaPP'] for r in pairs)/len(pairs),'positivePairs':sum(r['deltaPP']>0 for r in pairs)}
pathlib.Path('result-aggregate.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({'meanDeltaPP':out['meanDeltaPP'],'positivePairs':out['positivePairs'],'pairs':pairs},indent=2))
