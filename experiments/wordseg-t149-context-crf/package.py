import shutil,pathlib
p=pathlib.Path(__file__).resolve().parent
base=p.parent/'payank-t135-corrected-qat-distill/trimmed/distill-ep2'
for id in ['zero','unary-6101','unary-2718','pair-6101','pair-2718']:
    d=p/'packages'/id
    shutil.copytree(base,d,dirs_exist_ok=True)
    shutil.copy(p/'crf.mjs',d/'crf.mjs')
    shutil.copy(p/'runtime-proposed.mjs',d/'runtime.mjs')
    if id=='zero':(d/'crf.bin').write_bytes(bytes(42))
    else:shutil.copy(p/(id+'.bin'),d/'crf.bin')
    n=sum(f.stat().st_size for f in d.rglob('*') if f.is_file())
    assert n==58914,(id,n)
    print(id,n)
