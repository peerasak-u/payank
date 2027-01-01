import pathlib, json, hashlib, shutil, os
P=pathlib.Path(__file__).resolve().parent
T=pathlib.Path(os.environ.get('T48_PACKAGE',str(P.parent/'payank-t48-runtime-trim/packages/f32')))
f=json.loads((P/'frozen-fit.json').read_text())
res={'scope':'Selected only on independent fit, before official scoring. External teacher lineage kept separate.', 'comparison':{}, 'arms':[]}
for key,id in f['selected'].items():
 mode,typ=key.split('-')
 a=next(x for x in f['arms'] if x['id']==id)
 if typ=='hybrid' and a[typ]['objective']<f['baseline']['objective']+.003:continue
 d=P/'final'/key
 shutil.copytree(P/'packages'/id,d,dirs_exist_ok=True)
 cfg={k:a[typ][k] for k in ('threshold','mix','gate')}
 (d/'result.json').write_text(json.dumps(cfg,separators=(',',':'))+'\n')
 if typ=='hybrid':
  shutil.copyfile(T/'weights.bin',d/'primary.bin')
  shutil.copyfile(T/'result.json',d/'primary.json')
 # runtime paths, manifest and byte sum exactly match package
 files={str(p.relative_to(d)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(d.rglob('*')) if p.is_file()}
 size=sum((d/n).stat().st_size for n in files)
 res['arms'].append({'id':key,'source':id,'config':cfg,'rawBytes':size,'files':files,'fit':a[typ]})
 res['comparison'][key]=key
(P/'release-frozen.json').write_text(json.dumps(res,indent=2)+'\n')
print(json.dumps(res,indent=2))
