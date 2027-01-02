import json,collections
items=[json.loads(s)for s in open('errors-private.jsonl')];cl=[s.rstrip().split('\t')for s in open('classification-private.tsv')]
assert len(items)==len(cl)==72 and [int(r[0])for r in cl]==list(range(72))
out=collections.defaultdict(collections.Counter)
for r,(_,where,kind) in zip(items,cl):
 label='positive' if r['y'] else 'negative';status='base-correct' if r['base']==r['y'] else 'base-error'
 for k in ['all',label,label+'|'+status,label+'|'+r['pool']]:
  out[k]['count']+=1;out[k][where]+=1;out[k][where+'_'+kind]+=1
r=json.load(open('inventory-aggregate.json'));r['contextAudit']={k:dict(v) for k,v in out.items()};r['meaning']={'local':'cue reasonably interpretable inside existing 12 UTF16 each side','outside':'key disambiguating cue partly or wholly outside local context; full sentence supplies evidence','ambiguous':'even full sentence does not clearly determine target semantics for this reviewer','explicit':'marker count/separation or explicit abbreviation language','context':'weaker title/organization/role cue or contextual interpretation'}
r['caveat']='Manual one-reviewer attribution on all residual errors from training-only synthetic crossfit; not causal, no successful control sample, repeated author patterns; outside cue does not prove wider context improves, no test tuning.'
open('audit-aggregate.json','w').write(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
