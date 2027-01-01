import json,pathlib,collections
P=pathlib.Path.cwd();W=P.parent;Q=W/'payank-t65-quality-gate'
a=list(map(json.loads,(Q/'dual-state-private.jsonl').read_text().splitlines()))
maskonly=[{**r['row'],'maskPositions':r['shortMask'],'shortMaskPositions':r['shortMask'],'longMaskPositions':r['longMask']}for r in a]
quality=list(map(json.loads,(Q/'seed-quality-private.jsonl').read_text().splitlines()));expanded=list(map(json.loads,(Q/'clean-train-private.jsonl').read_text().splitlines()))
assert len(maskonly)==len(quality)==2329 and len(expanded)==2965
meta={'scope':'Factorial clean-only dataset quality ablation. Mask-only exact same 2329 seed examples with separated criterion masks; quality-only same examples plus third-review adjudication; quality-expanded adds same 636 T63 clean train. Same zero initialization, architecture, optimizer and threshold selection. No benchmark training.','arms':{}}
for name,rows in [('maskonly',maskonly),('quality',quality),('expanded',expanded)]:
 d=P/name;d.mkdir(exist_ok=True);(d/'clean-train-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in rows));meta['arms'][name]={'rows':len(rows),'shortMask':sum(len(r['shortMaskPositions'])for r in rows),'longMask':sum(len(r['longMaskPositions'])for r in rows)}
(P/'design-aggregate.json').write_text(json.dumps(meta,indent=2));print(meta)
