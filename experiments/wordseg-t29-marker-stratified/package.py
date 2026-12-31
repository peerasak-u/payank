from pathlib import Path
import hashlib,shutil,json
T=Path('../arena-t25-nodict-contrast/package')
C=json.load(open('fit-selection.json'))
for m in C['arms']:
 a=m['arm'];d=Path('package-'+a);d.mkdir(exist_ok=True)
 for f in ['base/features.mjs','base/syllable-features.mjs','base/rules.mjs','base/payank/dist/phonology.js','base/payank/dist/context.js','base/payank/dist/lexicon.js','base/payank/dist/index.js','abbr-candidates.mjs','abbr-model.json','learned-abbr.mjs','node-loader.mjs']:
  p=d/f;p.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(T/f,p)
 (d/'features.mjs').write_text(Path('features.mjs').read_text().replace('../arena-t25-nodict-contrast/package/','./'))
 shutil.copyfile('runtime.mjs',d/'runtime.mjs');shutil.copyfile('native-indic.mjs',d/'native-indic.mjs')
 shutil.copyfile(a+'.bin',d/'weights.bin')
 (d/'result.json').write_text(json.dumps({k:m[k]for k in ['features','scale','bias','threshold']},indent=2))
 files={str(p.relative_to(d)):hashlib.sha256(p.read_bytes()).hexdigest()for p in sorted(d.rglob('*'))if p.is_file()}
 n=sum((d/p).stat().st_size for p in files)
 assert n<=1440000
 (Path('frozen-'+a+'.json')).write_text(json.dumps({'id':'T29-marker-stratified-'+a,'rawBytes':n,'files':files,'selection':m},indent=2));print(a,n)
