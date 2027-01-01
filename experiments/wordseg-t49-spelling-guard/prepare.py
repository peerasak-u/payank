import pathlib,os,shutil,json
P=pathlib.Path(__file__).resolve().parent;src=pathlib.Path(os.environ['T48_PACKAGE'])
variants={'control':None,'no-dependent-vowels':r'/[ะาำๅ]/u','no-dependent-and-repetition':r'/[ะาำๅๆ]/u'}
for mode,guard in variants.items():
 d=P/'packages'/mode;shutil.copytree(src,d,dirs_exist_ok=True)
 if guard:
  p=d/'runtime.mjs';s=p.read_text().replace('if(z[i]>cfg.threshold)',f'if(z[i]>cfg.threshold&&!{guard}.test(q.text[i]))');p.write_text(s)
