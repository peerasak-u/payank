from pathlib import Path
import shutil,sys,subprocess
D=Path(__file__).resolve().parent;B=D.parent/'wordseg-v8/work';mode=sys.argv[1];assert mode in ['joint','cascade'];W=D/('work-'+mode);W.mkdir(exist_ok=True);(W/'data').mkdir(exist_ok=True)
for p in ['train.py','runtime.mjs','features.mjs','prepare.mjs','model.mjs','variant.mjs','span.mjs','span_train.mjs','test.mjs','score.py','audit.py','pack.mjs','node-loader.mjs','dev_logits.py','calibrate.mjs','freeze-v6.mjs','predict-v6.mjs','benchmark-v6.sh']:shutil.copy2(B/p,W/p)
shutil.copytree(B/'payank',W/'payank',dirs_exist_ok=True)
if mode=='cascade':
 p=W/'train.py';s=p.read_text().replace("('dilated','dilated-joint')","('dilated','dilated-joint','dilated-morphcascade')").replace("('joint','cascade','dilated-joint')","('joint','cascade','dilated-joint','dilated-morphcascade')").replace("mode=='cascade'","mode in ('cascade','dilated-morphcascade')").replace("self.mode=='cascade'","self.mode in ('cascade','dilated-morphcascade')")
 p.write_text(s)
 p=W/'runtime.mjs';s=p.read_text().replace("cfg.mode==='cascade'","(cfg.mode==='cascade'||cfg.mode==='dilated-morphcascade')");p.write_text(s)
subprocess.check_call([sys.executable,str(D/'add-morph.py'),str(W)])
