"""Size-filter T122 frozen fit candidates without any refitting or new evaluation; use exact existing thresholds."""
import pathlib,shutil,json,hashlib
P=pathlib.Path.cwd();W=P.parent
F=json.loads((W/'payank-t122-active-distill/frozen-fit.json').read_text());models={}
for a in F['arms']:
 k=a['id'];src=W/'payank-t122-active-distill'/('final' if 'files' in a else 'packages')/k;d=P/'combined-final'/k
 shutil.copytree(src,d,dirs_exist_ok=True)
 if 'files' not in a:
  cfg=json.loads((d/'result.json').read_text());cfg['threshold']=a['threshold'];(d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 if 'files' in a:assert all(hashlib.sha256((d/f).read_bytes()).hexdigest()==h for f,h in a['files'].items()),k
 models[k]=str(d.relative_to(W))
s=(P/'pack.py').read_text();s=s.replace("models={a['id']:'payank-t127-isolated-active/final/'+a['id'] for a in json.loads((P/'frozen-fit.json').read_text())['arms']}",'models='+repr(models)).replace("P/'packed'/k","P/'combined-packed'/k").replace("P/'pack-aggregate.json'","P/'combined-pack-aggregate.json'")
exec(s,{'__name__':'__main__'})
s=(P/'trim.py').read_text().replace("models={k:'payank-t127-isolated-active/packed/'+k for k in json.loads((P/'pack-aggregate.json').read_text())['models']}","models={k:'payank-t127-isolated-active/combined-packed/'+k for k in json.loads((P/'combined-pack-aggregate.json').read_text())['models']}").replace("P/'trimmed'/k","P/'combined-trimmed'/k").replace("P/'trim-aggregate.json'","P/'combined-trim-aggregate.json'")
exec(s,{'__name__':'__main__'})
cap=69034;t=json.loads((P/'combined-trim-aggregate.json').read_text())['models'];arms=[]
for a in F['arms']:
 arms.append({'id':a['id'],'objective':a['objective'],'old':a['scores']['old']['objective'],'fresh':a['fresh'],'T109':a['scores']['T109']['objective'],'threshold':a['threshold'],'rawBytes':a['rawBytes'],'packedBytes':t[a['id']]['trimmedPackageBytes'],'underCap':t[a['id']]['trimmedPackageBytes']<=cap})
best=lambda x:sorted(x,key=lambda a:(-a['objective'],a['packedBytes'],a['id']))[0] if x else None
o={'scope':'T122 already frozen fit-optimal thresholds unchanged; lossless rANS and same source trim all candidates, then filter exact full package byte cap, no new fit or evaluation.','cap':cap,'arms':arms,'bestCap':best([a for a in arms if a['underCap']]),'capByPolicy':{p:best([a for a in arms if a['underCap'] and a['id'].startswith(p)])for p in ['hardS','soft85']},'bestByPolicy':{p:best([a for a in arms if a['id'].startswith(p)])for p in ['hardS','soft85']}}
(P/'combined-cap-aggregate.json').write_text(json.dumps(o,indent=2)+'\n');print(o['bestCap'],o['capByPolicy'])
