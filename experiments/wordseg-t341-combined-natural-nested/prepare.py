import numpy as np,json
out=[]
for k in range(3):
 base=np.fromfile(f'../T278-nested-distill-oof/outer{k}-soft-private.f32',dtype='<f4')
 oldw=np.fromfile(f'../T277-long-gradient-oof/fold{k}-weights-private.f32',dtype='<f4')
 y=np.fromfile(f'../T338-natural-train-extended/f{k}-hard.f32',dtype='<f4')
 neww=np.fromfile(f'../T338-natural-train-extended/f{k}-weights.f32',dtype='<f4')
 assert len(oldw)==len(base) and len(y)==len(neww) and len(y)-len(base)==34639
 np.concatenate([base,y[len(base):]]).tofile(f'f{k}-soft.f32')
 np.concatenate([oldw,neww[len(base):]]).tofile(f'f{k}-weights.f32')
 out.append(dict(fold=k,basePositions=len(base),newPositions=len(y)-len(base),baseSoftUnchanged=True,baseLongWeightsUnchanged=True,appendMeanWeight=float(neww[len(base):].mean())))
open('prepare-aggregate.json','w').write(json.dumps(out,indent=2)+'\n');print(out)
