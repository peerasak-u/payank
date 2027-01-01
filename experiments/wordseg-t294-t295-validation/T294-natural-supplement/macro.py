import json,numpy as np,pathlib,sys
sys.path.insert(0,str(pathlib.Path('../official-eval-only').resolve()))
from thaiws import align,word_counts,boundary_counts,f1,bootstrap_weights
names=['legal','labor','tourism','tech','scholarly'];models=['T131','T280','T292'];refs=['reviewerA','reviewerB'];data={n:json.load(open('score-'+n+'-aggregate.json')) for n in names}
def load(p):return [json.loads(l) for l in pathlib.Path(p).read_text().strip('\n').split('\n') if l]
out={'scope':'Descriptive macro over five prefreeze supplemental natural registers, 89 documents; both blind SHORT references, no official benchmark, no strict row subset met. Unbalanced document counts; no release decision.', 'docs':{n:data[n]['docsValid'] for n in names},'macro':{},'macroPairedT292Deltas95CI':{},'macroPairedT280vsT131Delta95CI':{}}
for j,r in enumerate(refs):
 out['macro'][r]={m:{k:float(np.mean([data[n][r]['models'][m][k] for n in names])) for k in ['wordF1','boundaryF1']} for m in models}
 bootW=[];bootB=[]
 for i,n in enumerate(names):
  raw=load('raw-'+n+'.jsonl');pred={p['id']:p for p in load('pred-'+n+'-private.jsonl')};ann={a['id']:a for a in load(f'review-{n}-'+('a' if j==0 else 'b')+'-private.jsonl')}
  valid={r['id'] for r in json.load(open(f'annotation-{n}-freeze-private.json'))['ids'] if r['valid']};raw=[r for r in raw if r['id'] in valid];gold=[{'id':r['id'],'text':r['text'],'gold':align(r['text'],ann[r['id']]['shortTokens'])} for r in raw]
  ps=[[{'id':r['id'],'tokens':pred[r['id']][m]} for r in raw]for m in models];W=bootstrap_weights(len(raw),294100+i,10000)
  bootW.append(np.array([f1(W@word_counts(gold,p)) for p in ps]));bootB.append(np.array([f1(W@boundary_counts(gold,p)) for p in ps]))
 bw=np.mean(bootW,axis=0);bb=np.mean(bootB,axis=0)
 out['macroPairedT292Deltas95CI'][r]={m:{'wordPP':out['macro'][r]['T292']['wordF1']-out['macro'][r][m]['wordF1'],'wordCI':np.quantile(bw[2]-bw[i],[.025,.975]).tolist(),'boundaryPP':out['macro'][r]['T292']['boundaryF1']-out['macro'][r][m]['boundaryF1'],'boundaryCI':np.quantile(bb[2]-bb[i],[.025,.975]).tolist()} for i,m in enumerate(models[:2])}
 out['macroPairedT280vsT131Delta95CI'][r]={'wordPP':out['macro'][r]['T280']['wordF1']-out['macro'][r]['T131']['wordF1'],'wordCI':np.quantile(bw[1]-bw[0],[.025,.975]).tolist()}
out['perRegister']={n:{r:{m:{k:data[n][r]['models'][m][k] for k in ['wordF1','boundaryF1']} for m in models}for r in refs} for n in names}
pathlib.Path('macro-aggregate.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:out[k] for k in ['macro','macroPairedT292Deltas95CI','macroPairedT280vsT131Delta95CI']},indent=2))
