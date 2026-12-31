"""Atomic, fingerprinted epoch checkpoint with best-model retention.
The payload is training state only; never includes official benchmark data."""
import os,pathlib,hashlib,json,torch

def sha(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1<<20),b''):h.update(b)
 return h.hexdigest()

def fingerprint(data,code,seed,batch,epochs,extra=None):
 files={p.name:sha(p) for p in sorted(data.iterdir()) if p.is_file() and p.name.startswith(('train.','dev.')) and p.suffix in ('.jsonl','.bin')}
 return {'schema':1,'data':files,'trainerSha':sha(code),'checkpointSha':sha(__file__),'seed':seed,'batch':batch,'epochs':epochs,'extra':extra or {}}

def atom_json(p,obj):
 t=p.with_suffix(p.suffix+'.tmp');t.write_text(json.dumps(obj,indent=2));os.replace(t,p)

def atom_torch(p,obj):
 t=p.with_suffix(p.suffix+'.tmp');torch.save(obj,t);os.replace(t,p)

def restore(M,m,opt,fp):
 p=M/'checkpoint.pt'
 if not p.exists():return 1,-1,None,None,0
 q=torch.load(p,map_location='cpu',weights_only=True)
 if q['fingerprint']!=fp:raise ValueError('Checkpoint fingerprint differs from exact current training inputs/config')
 m.load_state_dict(q['model']);opt.load_state_dict(q['opt']);torch.set_rng_state(q['rng']);ep=q['epoch']
 print('RESUMED',ep,'next',ep+1,'best',q['best'],'optimizer step',max(int(v.get('step',0)) for v in opt.state.values()),flush=True)
 return ep+1,q['best'],q['best_state'],q['best_dev'],q['best_epoch']

def save(M,m,opt,fp,ep,best,best_state,best_dev,best_epoch):
 obj={'epoch':ep,'fingerprint':fp,'model':m.state_dict(),'opt':opt.state_dict(),'rng':torch.get_rng_state(),'best':best,'best_state':best_state,'best_dev':best_dev,'best_epoch':best_epoch}
 ident=M/f'checkpoint-e{ep:02}.pt';atom_torch(ident,obj)
 temp=M/'checkpoint.pt.tmp';temp.unlink(missing_ok=True);os.link(ident,temp);os.replace(temp,M/'checkpoint.pt')
 atom_json(M/'checkpoint-info.json',{'epoch':ep,'best':best,'best_epoch':best_epoch,'sha256':sha(ident),'filename':ident.name,'fingerprint':fp})
 for old in sorted(M.glob('checkpoint-e*.pt'))[:-2]:old.unlink()
 print('CHECKPOINT',ep,ident.name,flush=True)

def done(M,fp,best,best_epoch):
 info=json.load(open(M/'checkpoint-info.json'))
 assert info['fingerprint']==fp and info['epoch']==fp['epochs'] and info['best']==best and info['best_epoch']==best_epoch
 atom_json(M/'done.json',{'fingerprint':fp,'epoch':info['epoch'],'best':best,'best_epoch':best_epoch,'bestWeightsSha':sha(M/'best.pt'),'checkpointSha':info['sha256']})
