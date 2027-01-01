import pathlib,hashlib,json
P=pathlib.Path.cwd();W=P.parent
d=json.load(open('result-aggregate.json'));h=json.load(open('social-held-aggregate.json'))
assert d['eligible'] and d['heldCandidate']=='social6101-ep2'
assert h['comparison']['incumbent']['bootstrap95PP'][0]>0 and h['comparison']['repeat']['bootstrap95PP'][0]>0
m=next(a for a in d['arms']if a['id']=='social6101-ep2');assert m['trimmedBytes']<=60219
assert m['objective']>=.9012259830621564-.001
f={'scope':'One prospectively selected T170 seed6101 after matched fit and independent social strict reserve positive CI. OpenThai evaluation-only, no threshold/weights tuning, no second seed/rerank. Compare fixed T131 official. Promote compact champion only if Word F1 exceeds T131 by >=0.10 pp with no material CPU regression; otherwise retain T131 universal. Social held remains evaluation-only, not human gold.','candidate':'social6101-ep2','packageFiles':m['files'],'rawBytes':m['trimmedBytes'],'preregisterSHA256':hashlib.sha256((P/'preregister.json').read_bytes()).hexdigest(),'fitSHA256':hashlib.sha256((P/'result-aggregate.json').read_bytes()).hexdigest(),'heldSHA256':hashlib.sha256((P/'social-held-aggregate.json').read_bytes()).hexdigest()}
p=P/'official-freeze.json';assert not p.exists();p.write_text(json.dumps(f,indent=2)+'\n');print(f['candidate'],f['rawBytes'])
