import pathlib,json,hashlib,shutil
T=pathlib.Path('../arena-t25-nodict-contrast/package')
A=json.load(open('fit-selection.json'))['arms']
for a in A:
 arm=a['arm'];d=pathlib.Path('package-'+arm);d.mkdir(exist_ok=True)
 for f in ['base/features.mjs','base/syllable-features.mjs','base/rules.mjs','base/payank/dist/index.js','base/payank/dist/phonology.js','base/payank/dist/context.js','base/payank/dist/lexicon.js','learned-abbr.mjs','abbr-candidates.mjs','abbr-model.json','node-loader.mjs']:
  q=d/f;q.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(T/f,q)
 for f in ['features.mjs','runtime.mjs','sequence.mjs','span-grammar.mjs','markov-runtime.mjs']:
  (d/f).write_text(pathlib.Path(f).read_text().replace('../arena-t25-nodict-contrast/package/','./'))
 if arm=='grammar':
  for f in ['binary-wordness-packed.bin','binary-wordness-packed.json']:shutil.copyfile(f,d/f)
 shutil.copyfile(arm+'.bin',d/'weights.bin')
 (d/'result.json').write_text(json.dumps({k:a[k]for k in ['arm','features','scale','bias','threshold']},indent=2))
 files={str(f.relative_to(d)):hashlib.sha256(f.read_bytes()).hexdigest()for f in sorted(d.rglob('*'))if f.is_file()}
 n=sum((d/f).stat().st_size for f in files);assert n<=1440000
 pathlib.Path('frozen-'+arm+'.json').write_text(json.dumps({'id':'T35-'+arm,'rawBytes':n,'files':files,'selection':a},indent=2));print(arm,n)
