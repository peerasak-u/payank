import pathlib,json,collections
P=pathlib.Path(__file__).resolve().parent;W=P.parent
sets={k:list(map(json.loads,(W/p/'dataset-final-private.jsonl').read_text().splitlines())) for k,p in [('T54','payank-t54-own-teacher'),('T55','payank-t55-mixed-teacher'),('T56','payank-t56-real-teacher')]}
for group,names in [('synthetic',['T54','T55']),('combined',['T54','T55','T56']),('real',['T56'])]:
 d=P/group;d.mkdir(exist_ok=True)
 rows=[{**r,'teacherSource':k} for k in names for r in sets[k] if r['partition']=='train']
 (d/'train-final-private.jsonl').write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n'for r in rows))
 print(group,len(rows),dict(collections.Counter(r['teacherSource']for r in rows)))
