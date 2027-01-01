import pathlib,json
P=pathlib.Path.cwd();s=json.loads((P/'sampling-aggregate.json').read_text());f=json.loads((P/'float-frozen-fit.json').read_text());q=json.loads((P/'student-frozen-fit.json').read_text());o={'scope':'T113 learning curve results; same b18 capacity, architecture, seed and epoch count. p025rep isolates repeated 25% exposures vs 100% unique additions, same total update count. Single draw, fit-only, not independent held/official.','arms':{}}
for k,v in s['arms'].items():
 a=next(x for x in f['selectedDetails']if x['id'].startswith(k+'-'));b=next(x for x in q['selectedDetails']if x['id'].startswith(k+'-'))
 o['arms'][k]={'uniqueAdded':v['addedUniquePositions'],'totalUpdates':v['totalFloatUpdates8epochs'],'float':a,'student':b}
(P/'quantity-aggregate.json').write_text(json.dumps(o,indent=2)+'\n')
for k,v in o['arms'].items():print(k,v['uniqueAdded'],v['totalUpdates'],v['float']['objective'],v['student']['objective'],v['student']['id'])
