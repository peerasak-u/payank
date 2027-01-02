import json,gzip,glob,tarfile,collections,hashlib,pathlib
R=pathlib.Path('../rebuild');P=pathlib.Path('.');C=pathlib.Path('../../payank-recover/experiments')
v13bytes=(R/'v13-private.jsonl').read_bytes();assert gzip.open('../payank-clean-v13-10698-private.jsonl.gz','rb').read()==v13bytes
rows=[json.loads(l)for l in v13bytes.splitlines()]
fields=['id','text','tokens','longTokens','maskPositions','shortMaskPositions','longMaskPositions','partition','reviewStatus','qualityStatus','short','long','textSha256','reviewId']
def sig(r):return json.dumps({k:r.get(k) for k in fields},ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
def key(r):return hashlib.sha256(sig(r)).hexdigest()
archives=[
 ('v2','Payank-clean-room-quality-v2-2965-private.tar.gz','./payank-t65-quality-gate/clean-train-private.jsonl','T65-quality',None,2965),
 ('v3','Payank-clean-room-targeted-v3-3573-private.tar.gz','./payank-t69-clean-targeted-growth/clean-train-private.jsonl','T67-targeted','wordseg-t67-targeted-clean/consensus.py',3573),
 ('v4','Payank-clean-room-v4-4133-private.tar.gz','./payank-t73-clean-coverage-growth/clean-train-private.jsonl','T71-coverage','wordseg-t71-coverage-repair/consensus.py',4133),
 ('v5','Payank-clean-room-v5-5318-private.tar.gz','./payank-t75-clean-broad-growth/clean-train-private.jsonl','T72-broad','wordseg-t72-broad-reannotation/consensus.py',5318),
 ('v6','payank-clean-v6-6571-private.jsonl.gz',None,'T77-Wiki','wordseg-t77-wiki-focus/consensus.py',6571),
 ('v7','payank-clean-v7-6719-private.jsonl.gz',None,'T84-context','wordseg-t84-context-diversity/gate.mjs',6719),
 ('v8','payank-clean-v8-7819-private.jsonl.gz',None,'T88-nonwiki','wordseg-t88-nonwiki-quality/consensus.py',7819),
 ('v9','payank-clean-v9-8222-private.jsonl.gz',None,'T92-contrast','wordseg-t92-contrast-coverage/gate.mjs',8222),
 ('v10','payank-clean-v10-9270-private.jsonl.gz',None,'T98-diverse','wordseg-t98-diverse-raw/consensus.py',9270),
 ('v11','payank-clean-v11-9513-private.jsonl.gz',None,'T99-long-lexical','wordseg-t99-long-lexical-coverage/gate.mjs',9513),
 ('v12','payank-clean-v12-9821-private.jsonl.gz',None,'T109-name-context','wordseg-t109-name-context/gate.mjs',9821),
 ('v13','../payank-clean-v13-10698-private.jsonl.gz',None,'T116-active-correction','wordseg-t116-active-correction/consensus.py',10698)]
lineage={};archive_report=[];prev=set();origin_count=collections.Counter()
for version,name,member,origin,gate,want in archives:
 p=P/'source'/name if not name.startswith('../')else P/name
 if member:
  with tarfile.open(p) as tar: rr=[json.loads(l)for l in tar.extractfile(member)]
 else:rr=[json.loads(l)for l in gzip.open(p,'rt')]
 assert len(rr)==want and all(x.get('partition')=='train' for x in rr)
 keys={key(x)for x in rr};assert len(keys)==want
 delta=keys-prev;retained=len(keys&prev);dropped=len(prev-keys)
 # v3/4/5 are strict append, v6 removes six; all later strict append.
 if version!='v6':assert dropped==0
 else:assert dropped==6
 for x in rr:
  k=key(x)
  if k not in lineage:
   lineage[k]={'archive':name,'version':version,'member':member,'origin':origin,'gateSource':gate}
 archive_report.append({'version':version,'rows':want,'retainedPrevious':retained,'added':len(delta),'dropped':dropped,'origin':origin,'gateSource':gate})
 prev=keys
assert prev=={key(r)for r in rows}
# Every explicit status matched to verified originating gate semantics (reviewStatus is direct per-row metadata).
verified=[];excluded=collections.Counter();by_origin=collections.Counter();base=0
for i,r in enumerate(rows):
 if r.get('qualityStatus') in ('dual-reviewed','third-reviewed'):base+=1;continue
 k=key(r);src=lineage[k];status=r.get('reviewStatus')
 if status=='localized_uncertainty_masked':excluded['localized_uncertainty']+=1;continue
 if status not in ('exact','partial','exact_consensus','partial_consensus'):excluded['unknown_status']+=1;continue
 if r.get('short')!='|'.join(r['tokens'])or r.get('long')!='|'.join(r['longTokens']):excluded['stale_pipe']+=1;continue
 if hashlib.sha256(r['text'].encode()).hexdigest()!=r.get('textSha256'):excluded['text_hash']+=1;continue
 if not src['gateSource']:excluded['missing_gate']+=1;continue
 # Code evidence of explicit status semantics, all version-specific origin gates checked.
 code=(C/src['gateSource']).read_text()
 assert 'reviewStatus' in code and 'shortMaskPositions' in code and 'longMaskPositions' in code
 if src['origin'] in ('T67-targeted','T71-coverage'):
  assert status in ('exact_consensus','partial_consensus')and r.get('confidence')=='high'and r.get('reviewId')
  assert "q['confidence']!='high'" in code
 else:
  assert status in ('exact','partial')
  if src['gateSource'].endswith('.py'):assert "r['confidence']!='high'or q['confidence']!='high'" in code
  else:assert "A.confidence!=='high'||B.confidence!=='high'||C?.confidence==='uncertain'" in code
 # persist row index/hash privately; never alter original row or status
 verified.append({'rowIndexV13':i,'id':r['id'],'exactAnnotationIdentitySHA256':k,'reviewStatus':status,**src,'basis':'exact frozen per-row acceptance status plus original gate code; reviewer transcript not necessarily recovered'})
 by_origin[src['origin']]+=1
assert base+len(verified)+sum(excluded.values())==len(rows)
(P/'verified-provenance-supplement-private.jsonl').write_text(''.join(json.dumps(x,ensure_ascii=False)+'\n'for x in verified))
agg={'v13OriginalByteExact':True,'archiveLineage':archive_report,'baseExplicit':base,'additionalVerified':len(verified),'excluded':dict(excluded),'totalEligibleRows':base+len(verified),'verifiedByOrigin':dict(by_origin),'reviewerTranscriptCaveat':True,'originalT403Unchanged':True,'noOfficialRetiredAccess':True}
(P/'lineage-aggregate.json').write_text(json.dumps(agg,indent=2)+'\n')
print(json.dumps(agg,indent=2))
