"""Overall predeclared family winners ranked solely on identical independent dev."""
import pathlib,json,hashlib,datetime
D=pathlib.Path(__file__).resolve().parent
v6=D.parent/'wordseg-v6-clean';f=json.load(open(v6/'family-frozen.json'));v7=json.load(open(D/'v7-preselection.json'));p=D/'work/models/frozen.json'
assert hashlib.sha256(p.read_bytes()).hexdigest()==v7['frozenSha256']
assert v7['devSha256']==f['fixedDevSha256']
rows=[x for x in f['candidates'] if x['family']=='v5']+[f['v6Winner']]+[{'family':'v7','variant':'contextspan','id':v7['id'],'devF1':v7['devF1'],'rawBytes':v7['rawBytes'],'frozenSha256':v7['frozenSha256']}]
assert all(r['rawBytes']<=1000000 for r in rows)
rows.sort(key=lambda r:(-r['devF1'],r['rawBytes'],r['family']))
out={'timestamp':datetime.datetime.now(datetime.timezone.utc).isoformat(),'selectionRule':'independent dev macro objective only, smaller size tiebreak; official benchmark never used for selection','devSha256':f['fixedDevSha256'],'winner':rows[0],'familyWinners':rows}
p=D/'night-selection.json';assert not p.exists(),'do not overwrite selection';p.write_text(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
