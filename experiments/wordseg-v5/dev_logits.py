"""Independent dev only. Export quantized model logits for calibrating DP and ensemble."""
import pathlib,json,sys,torch,numpy as np
from train import Segmenter,Dataset,SEED
M=pathlib.Path('models')
def load(id):
 c=json.load(open(M/(id+'.json')));b=(M/(id+'.bin')).read_bytes()
 import hashlib;assert hashlib.sha256(b).hexdigest()==c['sha256']
 m=Segmenter(c['mode']);state=m.state_dict()
 for k,t in c['tensors'].items():
  a=np.frombuffer(b,dtype='<f4' if t['type']=='f32' else np.int8,count=t['n'],offset=t['offset']).astype(np.float32)
  if t['type']=='i8':a*=np.float32(t['scale'])
  state[k]=torch.from_numpy(a.reshape(t['shape']))
 m.load_state_dict(state);return m.eval()
def main():
 data=Dataset('dev');models=[(id,load(id)) for id in sys.argv[1:]]
 scores={id:[np.full(r['n'],-1e9,np.float32) for r in data.runs] for id,_ in models}
 with torch.inference_mode():
  for x,y,mask,am,ak,idx in data.batches(SEED,False):
   for id,model in models:
    o=model(x).cpu().numpy()
    for j,i in enumerate(idx):
     r=data.idx[i];a=r['start'];lo=r['lo'];hi=r['hi'];scores[id][r['runId']][lo:hi]=o[j,lo-a:hi-a]
 for id,s in scores.items():
  np.concatenate(s).astype('<f4').tofile(M/(id+'-dev-logits.bin'))
if __name__=='__main__':main()
