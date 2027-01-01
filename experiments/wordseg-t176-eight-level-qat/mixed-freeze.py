import pathlib,json,hashlib
P=pathlib.Path.cwd();W=P.parent;d=json.load(open('result-aggregate.json'));pairs=d['pairs']
assert len(pairs)==8 and all(x['deltaPP']>0 and x['threeFits'] for x in pairs)
configs={}
for k in ['p03','p06']:
 for ep in [2,4]:
  a=[x for x in pairs if x['id'].startswith(k+'-')and x['id'].endswith('ep'+str(ep))]
  assert len(a)==2
  configs[k+'-ep'+str(ep)]={'mean':sum(x['threeBit']for x in a)/2,'bytes':sum(x['threeBytes']for x in a)/2}
top=max(x['mean']for x in configs.values());winner=min((k for k,v in configs.items()if v['mean']>=top-.001),key=lambda k:configs[k]['bytes'])
assert winner=='p06-ep4';sel=json.load(open(W/'payank-t177-thaitrees-second-reserve/selection-aggregate.json'))
def mdl(p):
 f={str(x.relative_to(p)):hashlib.sha256(x.read_bytes()).hexdigest()for x in sorted(p.rglob('*'))if x.is_file()}
 return{'dir':str(p.relative_to(W)),'bytes':sum(x.stat().st_size for x in p.rglob('*')if x.is_file()),'files':f}
mods={'incumbent':mdl(W/'payank-t175-lossless-assets/packages/full-br'),'matched2':mdl(P/'packages2/p06-6101-ep4'),'oldDistill':mdl(W/'payank-t171-domain-distill/trimmed/old6101-ep2'),'candidate':mdl(P/'packages/p06-6101-ep4')}
assert mods['candidate']['bytes']==53844 and mods['candidate']['files']==next(x['files']for x in d['arms']if x['kind']=='3bit'and x['id']=='p06-6101-ep4')
out={'scope':json.load(open('held-decision.json'))['scope'],'decisionSHA256':hashlib.sha256((P/'result-aggregate.json').read_bytes()).hexdigest(),'reserveMapSHA256':sel['mapSHA256'],'configMeans':configs,'models':mods}
p=P/'mixed-freeze.json';assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print({k:v['bytes']for k,v in mods.items()})
