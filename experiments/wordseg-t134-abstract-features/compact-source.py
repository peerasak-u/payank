"""Only remove whitespace surrounding property tokens in pre-existing FRAMES table;
restrict to known literal table range and exact key-token sequences. Apply identical
transformation to T130 control comparison; no model, runtime behavior, or coefficients change."""
from pathlib import Path
import shutil, json,hashlib
P=Path.cwd()
S={'T134-zeroBase-ep4':P/'trimmed/zeroBase-ep4','T130-control':P.parent/'payank-t130-qat-dropPairs/trimmed/zeroBase-ep4'}
out={}
for k,src in S.items():
 d=P/'source-compact'/k;shutil.copytree(src,d,dirs_exist_ok=True)
 p=d/'base/payank/dist/phonology.js';s=p.read_text()
 a=s.index('export const FRAMES = [');b=s.index('\n];',a)
 old=s[a:b];new=old
 for oldtok,newtok in [('{ id: ','{id:'),(', leading: ', ',leading:'),(', afterOnset: ', ',afterOnset:'),(', coda: ', ',coda:'),(', score: ', ',score:'),(' },','},')]:
  assert old.count(oldtok)>30
  new=new.replace(oldtok,newtok)
 assert old!=new
 p.write_text(s[:a]+new+s[b:])
 size=lambda d:sum(f.stat().st_size for f in d.rglob('*')if f.is_file())
 out[k]={'before':size(src),'after':size(d),'saved':size(src)-size(d),'sameWeights':(d/'weights.rans').read_bytes()==(src/'weights.rans').read_bytes(),'files':{str(f.relative_to(d)):hashlib.sha256(f.read_bytes()).hexdigest()for f in d.rglob('*')if f.is_file()}}
(P/'source-compact-aggregate.json').write_text(json.dumps(out,indent=2)+'\n')
print({k:{n:v[n]for n in ['before','after','saved']}for k,v in out.items()})
