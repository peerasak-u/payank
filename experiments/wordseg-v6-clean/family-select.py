"""Predeclare family/overall selection solely from the unchanged independent dev.
Do not read any benchmark scores, files, or predictions. Each candidate is frozen.
"""
from pathlib import Path
import json,hashlib,datetime,argparse
D=Path(__file__).resolve().parent;v5=D.parent/'wordseg-v5-clean'
parser=argparse.ArgumentParser();parser.add_argument('--allow-incomplete',action='store_true',help='only for deadline; record unfinished variants');args=parser.parse_args()
locations={'baseline':D/'work','widehash':D/'work-widehash','maskweak':D/'work-maskweak','hier':D/'work-hier','bigspan':D/'work-bigspan','spanloss':D/'work-spanloss'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
v5path=v5/'models/frozen.json'
assert v5path.exists(),'V5 must have frozen its independent dev choice first'
v5f=json.loads(v5path.read_text());devsha=v5f['sourceFiles']['data/dev.jsonl'];size=json.loads((v5/'models/sizes.json').read_text());v5size=next(x for x in size if x['id']==v5f['selection']['id'])['rawBytes']
results=[{'family':'v5','variant':'dev-winner','devF1':v5f['selection']['f1'],'id':v5f['selection']['id'],'rawBytes':v5size,'frozenSha256':sha(v5path)}]
missing=[]
for name,dir in locations.items():
 p=dir/'models/frozen.json'
 if not p.exists():missing.append(name);continue
 f=json.loads(p.read_text())
 assert f['sourceFiles']['data/dev.jsonl']==devsha,'dev snapshot differs: '+name
 assert f['size']['rawBytes']<=1000000
 results.append({'family':'v6','variant':name,'id':f['selection']['id'],'devF1':f['selection']['f1'],'rawBytes':f['size']['rawBytes'],'frozenSha256':sha(p)})
if missing and not args.allow_incomplete:raise SystemExit('unfinished: '+', '.join(missing))
results.sort(key=lambda r:(-r['devF1'],r['rawBytes'],r['variant']))
family=next((v for v in results if v['family']=='v6'),None)
assert family is not None
pre=D/'v6-preselection.json'
if pre.exists():
 q=json.loads(pre.read_text());assert q['devSha256']==devsha and q['winner']['variant']==family['variant'] and q['winner']['frozenSha256']==family['frozenSha256'],'V6 frozen selection differs from preselection'
 for row in q['candidates']:
  assert any(r['family']=='v6' and r['variant']==row['variant'] and r['frozenSha256']==row['frozenSha256'] for r in results),'V6 candidate hash changed: '+row['variant']
manifest={'frozenAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'fixedDevSha256':devsha,'selectionRule':'highest independent dev macro objective; smaller raw bytes tiebreak; no official benchmark scores read','overallWinner':results[0],'v6Winner':family,'candidates':results,'unfinished':missing}
p=D/'family-frozen.json'
if p.exists():raise SystemExit('Family already frozen; do not overwrite selection after evaluation.')
p.write_text(json.dumps(manifest,indent=2));print(json.dumps(manifest,indent=2))
