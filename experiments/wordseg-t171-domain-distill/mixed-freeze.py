import pathlib,json,hashlib
P=pathlib.Path.cwd();W=P.parent;d=json.load(open('result-aggregate.json'));assert d['candidate']=='old6101-ep2'
a=d['eligible'][0];assert a['kind']=='old' and a['eligible'] and a['mean']>=.2
sel=json.load(open(W/'payank-t172-thaitrees-reserve/selection-aggregate.json'))
def manifest(p):return {str(f.relative_to(p)):hashlib.sha256(f.read_bytes()).hexdigest()for f in sorted(p.rglob('*'))if f.is_file()}
def model(p):return {'dir':str(p.relative_to(W)),'bytes':sum(f.stat().st_size for f in p.rglob('*')if f.is_file()),'files':manifest(p)}
mods={'incumbent':model(W/'payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2'),'hardSocial':model(W/'payank-t170-social-budget/trimmed/social6101-ep2'),'candidate':model(P/'trimmed/old6101-ep2')}
assert mods['candidate']['bytes']<=60219 and mods['candidate']['files']==next(x['files']for x in d['arms']if x['id']==d['candidate'])
out={'scope':'One preselected T171 old6101 candidate against T131 and hard social control. T172 raw domain reserve frozen before label review, four equal domains; strict consensus word F1 primary equal-domain macro, stable partial boundaries diagnostic only. Paired stratified bootstrap by independent source-doc row; candidate requires >=.3pp macro vs incumbent, CI lower >0, each domain deficit <=1pp, <=60219 B and no material speed regression before any official evaluation. No reranking/tuning or additional seeds on held. AI consensus, not human gold.','decisionSHA256':hashlib.sha256((P/'result-aggregate.json').read_bytes()).hexdigest(),'reserveMapSHA256':sel['mapSHA256'],'models':mods}
f=P/'mixed-freeze.json';assert not f.exists();f.write_text(json.dumps(out,indent=2)+'\n');print({k:v['bytes']for k,v in mods.items()})
