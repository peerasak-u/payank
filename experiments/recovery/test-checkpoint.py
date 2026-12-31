import pathlib,tempfile,torch,copy,json
from checkpoint import fingerprint,restore,save,done,atom_torch
with tempfile.TemporaryDirectory() as d:
 p=pathlib.Path(d);data=p/'data';data.mkdir();(data/'train.jsonl').write_text('{"text":"ทดสอบ"}\n');(data/'dev.jsonl').write_text('{"text":"ทดลอง"}\n');M=p/'models';M.mkdir();fp=fingerprint(data,pathlib.Path(__file__),7,2,2);torch.manual_seed(7);m=torch.nn.Linear(2,1);opt=torch.optim.AdamW(m.parameters(),lr=.003);x=torch.tensor([[1.,2.],[3.,4.]])
 def one(m,opt,ep):
  opt.param_groups[0]['lr']=.003*.86**(ep-1);opt.zero_grad();m(x).square().mean().backward();opt.step()
 one(m,opt,1);best=copy.deepcopy(m.state_dict());save(M,m,opt,fp,1,.9,best,{'f1':.9},1)
 one(m,opt,2);reference=copy.deepcopy(m.state_dict())
 m2=torch.nn.Linear(2,1);opt2=torch.optim.AdamW(m2.parameters(),lr=.01);start,b,bstate,bd,be=restore(M,m2,opt2,fp);assert (start,b,bd,be)==(2,.9,{'f1':.9},1);assert all(torch.equal(best[k],bstate[k]) for k in best);assert opt2.param_groups[0]['lr']==.003;assert max(int(v['step']) for v in opt2.state.values())==1;one(m2,opt2,start);assert all(torch.equal(reference[k],m2.state_dict()[k]) for k in reference);assert opt2.param_groups[0]['lr']==.003*.86 and max(int(v['step']) for v in opt2.state.values())==2;atom_torch(M/'best.pt',bstate);save(M,m2,opt2,fp,2,b,bstate,bd,be);done(M,fp,b,be);assert json.load(open(M/'done.json'))['best_epoch']==1
 bad=dict(fp);bad['seed']=8
 try:restore(M,m2,opt2,bad);raise AssertionError('changed fingerprint accepted')
 except ValueError:pass
 print('PASS exact optimizer/model resume, next epoch/LR, retained best, mismatched fingerprint rejected')
