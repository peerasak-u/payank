import pathlib,json,hashlib
P=pathlib.Path.cwd();W=P.parent
spec=[
('T110','payank-t110-label-quality-ablation','frozen-fit.json','final','compact','weak'),
('T110','payank-t110-label-quality-ablation','teacher-frozen-fit.json','teacher-final','float','weak'),
('T111','payank-t111-cohort-ablation','student-frozen-fit.json','student-final','compact','control'),
('T111','payank-t111-cohort-ablation','float-frozen-fit.json','float-final','float','control'),
('T112','payank-t112-selection-ablation','frozen-fit.json','final','compact','disagreement'),
('T112','payank-t112-selection-ablation','teacher-fit.json','teacher-final','float','disagreement'),
('T113','payank-t113-quantity-ablation','student-frozen-fit.json','student-final','compact','p000'),
('T113','payank-t113-quantity-ablation','float-frozen-fit.json','float-final','float','p000'),
('T114','payank-t114-granularity-ablation','frozen-fit.json','final','compact','soft85'),
('T114','payank-t114-granularity-ablation','teacher-fit.json','teacher-final','float','soft85')]
models=[];comparisons=[]
for study,dir,f,sub,kind,control in spec:
 j=json.load(open(W/dir/f));arms={x['id']:x for x in j.get('selectedDetails',j['arms']) if x['id'] in j['selected']};xs={}
 for id in j['selected']:
  if study=='T114'and kind=='compact' and '-mix-' not in id:continue
  v=arms[id];p=W/dir/sub/id;assert (p/'node-loader.mjs').exists(),p
  files=v['files'];assert files
  for n,h in files.items():assert hashlib.sha256((p/n).read_bytes()).hexdigest()==h,(p,n)
  key=id.split('-')[0] if study!='T111' or id.startswith('control-') else '-'.join(id.split('-')[:2])
  assert key not in xs,(study,kind,key)
  name=f'{study}-{kind}-{key}';xs[key]=name;models.append(dict(id=name,study=study,kind=kind,arm=key,dir=str(p.relative_to(W)),files=files,rawBytes=v['rawBytes'],fitObjective=v['objective']))
 for key,name in xs.items():
  if key!=control:comparisons.append(dict(study=study+'-'+kind,arm=name,control=xs[control]))
 if study=='T113':
  for a,b in [('p100','p025rep'),('p050','p100')]:comparisons.append(dict(study=study+'-'+kind,arm=xs[a],control=xs[b]))
(P/'models.json').write_text(json.dumps({'scope':'Predeclared fit-frozen ablation models and within-study controls, including p100 vs repeat matched updates; no held-based arm selection.','models':models,'comparisons':comparisons},indent=2)+'\n');print('models',len(models),'comparisons',len(comparisons))
