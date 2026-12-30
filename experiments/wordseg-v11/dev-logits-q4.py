import json,pathlib,sys,torch,numpy as np,hashlib
from train import Segmenter,Dataset,SEED
M=pathlib.Path('models')
def load(id):
 c=json.load(open(M/(id+'.json')));b=(M/(id+'.bin')).read_bytes();assert hashlib.sha256(b).hexdigest()==c['sha256'];m=Segmenter(c['mode']);state=m.state_dict()
 for k,t in c['tensors'].items():
  if t['type']=='q4g64':
   n=t['n'];g=t['group'];ng=(n+g-1)//g;packed=np.frombuffer(b,dtype=np.uint8,count=ng*g//2,offset=t['offset']);q=np.empty(ng*g,dtype=np.float32);q[::2]=(packed&15).astype(np.float32)-8;q[1::2]=(packed>>4).astype(np.float32)-8;sc=np.frombuffer(b,dtype='<f4',count=ng,offset=t['scaleOffset']);a=(q.reshape(ng,g)*sc[:,None]).reshape(-1)[:n].copy()
  else:
   a=np.frombuffer(b,dtype='<f4' if t['type']=='f32' else np.int8,count=t['n'],offset=t['offset']).astype(np.float32)
   if t['type']=='i8':a*=np.float32(t['scale'])
  state[k]=torch.from_numpy(a.reshape(t['shape']))
 m.load_state_dict(state);return m.eval()
data=Dataset('dev');mods=[(id,load(id)) for id in sys.argv[1:]];scores={id:[np.full(r['n'],-1e9,np.float32) for r in data.runs] for id,_ in mods}
with torch.inference_mode():
 for x,y,mask,am,ak,idx in data.batches(SEED,False):
  for id,m in mods:
   z=m(x).cpu().numpy()
   for j,i in enumerate(idx):
    r=data.idx[i];a=r['start'];lo=r['lo'];hi=r['hi'];scores[id][r['runId']][lo:hi]=z[j,lo-a:hi-a]
 for id,s in scores.items():np.concatenate(s).astype('<f4').tofile(M/(id+'-dev-logits.bin'))
 for id,m in mods:
  samples=[]
  for x,y,mask,am,ak,idx in data.batches(SEED,False):
   for j in range(min(3,len(idx))):samples.append({'features':x[j].tolist(),'logits':m(x[j:j+1])[0].tolist()})
   if len(samples)>=12:break
  (M/(id+'-parity.json')).write_text(json.dumps(samples,separators=(',',':')))
