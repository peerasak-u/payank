"""Fit-only geometry calibration for packed Markov score; no independent decoder or held labels."""
import json,sys,collections,pathlib,numpy as np
P=pathlib.Path(sys.argv[1]);span=[json.loads(l)for l in open(P/'abstract-spans-private.jsonl')];raw={i:b for i,a,b in json.load(open(P/'packed-eval-scores-private.json'))}
rows=collections.defaultdict(lambda:[[],[]]);allscore=[]
for l in open(P/'examples-private.jsonl'):
 g,i,y,k,f=json.loads(l)
 if g!='fit':continue
 a=span[k][1];z=raw[k];rows[(int(a[0]),int(a[1]))][y].append(z);allscore.append(z)
fixed=json.load(open('candidate-models-frozen.json'))['models']['binary_markov_order2']['threshold']
s=float(np.quantile(allscore,.75)-np.quantile(allscore,.25));s=max(.03,s)
centers={}
for (a,b),(neg,pos)in rows.items():
 if len(neg)<5 or len(pos)<5:continue
 n=min(len(neg),len(pos));shrink=n/(n+20);th=float((np.median(neg)+np.median(pos))/2)
 centers[f'{a}:{b}']=fixed+shrink*(th-fixed)
r={'globalThreshold':fixed,'globalIQR':s,'centers':centers,'scope':'T26 candidate FIT only; median midpoint of two labels, shrunk by min class count/(count+20) to fixed global fit threshold; require >=5 each; unseen geometry uses global threshold. Independent natural fit is used only for decoder weight selection. No held calibration.'}
pathlib.Path('geometry-calibration.json').write_text(json.dumps(r,separators=(',',':')));print({'strata':len(centers),'globalIQR':s,'threshold':fixed})
