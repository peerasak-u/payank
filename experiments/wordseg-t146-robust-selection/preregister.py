import pathlib,json,hashlib
P=pathlib.Path.cwd();W=P.parent
# Fixed previously fit-frozen candidates; do not choose using any T143/T144 annotations or scores.
spec=[
('incumbent-T131','payank-t131-corrected-qat-dropPairs/trimmed/zeroBase-ep2','eligible'),
('T123-tiny','payank-t123-qat/trimmed/zeroBase-ep1','eligible'),
('T129-sparse-ep2','payank-t129-corrected-qat/trimmed/zeroSparse-ep2','eligible'),
('T135-strict','payank-t135-corrected-qat-distill/trimmed/distill-ep2','eligible'),
('T136-rate60','payank-t136-rate-qat/trimmed/rate60-ep4','eligible'),
('T139-rate60','payank-t139-rate-distill/trimmed/rate60-ep12','eligible'),
('T141-posTwo60','payank-t141-qat-codebook-rate/trimmed/posTworate60-ep8','eligible'),
('T137-dropout','payank-t137-qat-context-dropout/trimmed/drop10-ep1','diagnostic'),
('T117-reference','payank-t117-hardS-champion/packages/T114-hardS','reference'),
('T123-reference','payank-t123-qat/trimmed/zeroSparse-ep4','reference'),
('T130-reference','payank-t130-qat-dropPairs/trimmed/zeroBase-ep4','reference'),
('T133-reference','payank-t133-qat-distill/trimmed/distill-ep4','reference')]
for seed in [2718,31415,20270101]:spec.append((f'T142-seed{seed}',f'payank-t142-seed-variance/trimmed/seed{seed}-ep2','seed-diagnostic'))
models=[]
for name,p,role in spec:
 d=W/p;assert(d/'node-loader.mjs').is_file(),d;files={str(x.relative_to(d)):hashlib.sha256(x.read_bytes()).hexdigest()for x in sorted(d.rglob('*'))if x.is_file()};size=sum((d/f).stat().st_size for f in files)
 if role=='eligible':assert size<=60219,(name,size)
 models.append({'id':name,'dir':p,'role':role,'rawPackageBytes':size,'files':files})
out={'scope':'Preregister before reserve annotations freeze; current compact cap 60,219 bytes. No candidate added or rejected based on reserve scores. Prior historical official scores only identify incumbent, not selection weights. All thresholds are previously frozen. Seed replicates diagnostic only, not promote by seed.','data':'T143 natural reserve and T144 fresh reserve, never train. Primary strict unanimous word-span F1, partial stable boundary separately to avoid discarding every difficult context.','selection':{'objective':'0.50 equally weighted existing fit-cohort (micro+source macro)/2 + .25 natural reserve dev source macro/micro Word F1 + .25 fresh reserve dev source macro/micro Word F1','guardrail':'Reject candidate if either new dev objective < incumbent by greater than 1 percentage point; require +0.20pp combined to promote, or within 0.10pp and ≥5% smaller as a storage Pareto candidate. Retain incumbent if none. Tie within 0.10pp favor smaller. One selected candidate and incumbent evaluated on independent combined sentinel held; no tuning or reranking, report paired family bootstrap and partial stable boundary diagnostic.','capBytes':60219},'models':models}
(P/'preregister.json').write_text(json.dumps(out,indent=2)+'\n');print(len(models),[(m['id'],m['rawPackageBytes'])for m in models])
