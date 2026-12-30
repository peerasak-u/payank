"""Train boundary scores plus a differentiable intact-gold-word objective.
No benchmark, no new labels; runtime and parameter count are unchanged.
"""
from pathlib import Path
import sys
p=Path(sys.argv[1])/'train.py';s=p.read_text()
needle='def fit(mode,train,dev):'
extra="""def word_span_loss(logits,y,mask):
 # Expected intact gold word probability under independent boundary posteriors.
 # Use only complete words between two labeled boundaries in a window center.
 valid=mask>0
 rows,cols=torch.where((y>.5)&valid)
 if rows.numel()<2:return logits.sum()*0
 same=rows[:-1]==rows[1:]
 r=rows[:-1][same];a=cols[:-1][same];b=cols[1:][same]
 if r.numel()==0:return logits.sum()*0
 neg=F.logsigmoid(-logits)*valid
 prefix=F.pad(neg.cumsum(dim=1),(1,0))
 lp=F.logsigmoid(logits[r,a])+F.logsigmoid(logits[r,b])+prefix[r,b]-prefix[r,a+1]
 prob=torch.exp(lp.clamp(max=0))
 weight=mask[r,a]
 return ((1-prob)*weight).sum()/weight.sum().clamp(min=1)

"""
assert needle in s;s=s.replace(needle,extra+needle)
needle='if morph is not None and ak.sum()>0:'
assert needle in s;s=s.replace(needle,'if epoch>1:loss=loss+.18*word_span_loss(logits,y,mask)\n   '+needle)
p.write_text(s)
