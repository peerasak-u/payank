import assert from 'node:assert/strict';
import {validateDualAnnotations,textDigest} from './validator.mjs';
const t='กขคฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหอฮ',lp=[...Array(t.length-1)].map((_,i)=>i+1);
function tokens(text,cuts=[]){let a=0;return [...cuts,text.length].map(b=>{const x=text.slice(a,b);a=b;return x})}
function fixture({text=t,role='TRAIN',learnable=role==='TRAIN'?lp:[],partial=true,S=[text],L=[text]}={}){
 const manifest={schemaVersion:'T436-dual-annotation-v1',allocationKey:'privateAllocation',attestations:{frozenBeforeReview:true,reviewerAssignmentsIndependent:true,blindAccessVerified:true,roleSeparationVerified:true,rawOverlapVetoSealed:true},allowPartialTrain:partial,reviewerIds:['reviewerA','reviewerB'],rows:[{id:'rowFixture',textSha256:textDigest(text),role,reviewerIds:['reviewerA','reviewerB'],learnablePositions:learnable}]};
 const raw=[{id:'rowFixture',text}],reviews=['reviewerA','reviewerB'].map(reviewerId=>({id:'rowFixture',reviewerId,shortTokens:[...S],longTokens:[...L],confidence:'high',uncertaintyPositions:[]}));
 return {manifest,raw,reviews};
}
let success=0,reject=0;function call(f){return validateDualAnnotations(f.manifest,f.raw,f.reviews)}
function privacy(r){const s=JSON.stringify(r.aggregate);for(const needle of ['rowFixture','reviewerA','reviewerB','privateAllocation',t,'shortTokens','maskedPositions'])assert(!s.includes(needle));assert.equal(r.aggregate.authorizesTrainingOrScoring,false)}
function pass(name,f,fn){const r=call(f);privacy(r);assert(r.aggregate.structuralValid,name);fn(r);success++}
function invalid(name,fn,code,opt){const f=fixture(opt);fn(f);const r=call(f);privacy(r);assert(!r.aggregate.structuralValid,name);assert.equal(r.privateResults,null,name);assert.deepEqual(r.aggregate.failures,{[code]:1},name);reject++}
function quarantine(name,fn,code,opt){const f=fixture(opt);fn(f);const r=call(f);privacy(r);assert(r.aggregate.structuralValid,name);assert.equal(r.aggregate.quarantinedRows,1,name);assert.equal(r.aggregate.reasons[code],1,name);assert.equal(r.privateResults.strictTrain.length+r.privateResults.strictEval.length+r.privateResults.partialTrain.length,0,name);reject++}
pass('strict train',fixture({S:tokens(t,[4,12]),L:tokens(t,[12])}),r=>{assert.equal(r.aggregate.strictTrainRows,1);assert.equal(r.privateResults.strictTrain[0].trustedPositions.find(x=>x.offset===4).S,1);assert.equal(r.privateResults.strictTrain[0].trustedPositions.find(x=>x.offset===4).L,0)});
pass('strict eval',fixture({role:'EVAL',S:tokens(t,[4,12]),L:tokens(t,[12])}),r=>{assert.equal(r.aggregate.strictEvalRows,1);assert.equal(r.privateResults.strictEval[0].shortTokens.length,3);assert.equal(r.privateResults.strictTrain.length,0)});
const unicode='e\u0301 👩‍💻 ก่า\r\nข';
const uniTokens=['e\u0301',' ','👩‍💻',' ','ก่า','\r\n','ข'];
pass('exact nonnormalized unicode/supplementary/CRLF',fixture({text:unicode,role:'EVAL',S:uniTokens,L:uniTokens}),r=>assert.equal(r.aggregate.strictEvalRows,1));
const f=fixture();f.reviews[0].shortTokens=tokens(t,[8]);
pass('partial gap neighbors',f,r=>{const q=r.privateResults.partialTrain[0];assert.deepEqual(q.maskedPositions,[7,8,9]);assert.equal(q.trustedPositions.length,lp.length-3);assert(!Object.hasOwn(q,'shortTokens')&&!Object.hasOwn(q,'longTokens'));assert.equal(r.aggregate.partialTrainRows,1);assert.equal(r.aggregate.strictEvalRows,0)});
const f2=fixture({learnable:lp.filter(x=>x%2===1)});f2.reviews[0].shortTokens=tokens(t,[8]);
pass('nearest tie conservative',f2,r=>assert.deepEqual(r.privateResults.partialTrain[0].maskedPositions,[5,7,9,11]));
const f3=fixture();f3.reviews[0].confidence='uncertain';f3.reviews[0].uncertaintyPositions=[8,10];f3.reviews[0].shortUncertaintyPositions=[8];f3.reviews[0].longUncertaintyPositions=[10];
pass('joint offset union mask',f3,r=>assert.deepEqual(r.privateResults.partialTrain[0].maskedPositions,[7,8,9,10,11]));
const f4=fixture();f4.reviews[0].confidence='uncertain';f4.reviews[0].uncertaintyPositions=[1,t.length-1];
pass('edge-adjacent mask',f4,r=>assert.deepEqual(r.privateResults.partialTrain[0].maskedPositions,[1,2,t.length-2,t.length-1]));
const f5=fixture();f5.reviews.reverse();f5.manifest.rows[0].reviewerIds.reverse();
pass('review order invariance',f5,r=>{assert.deepEqual(r.privateResults,call(fixture()).privateResults)});
const multi=fixture();const second=fixture({text:unicode,role:'EVAL',S:uniTokens,L:uniTokens});
multi.manifest.rows.push({...second.manifest.rows[0],id:'rowTwo'});multi.raw.push({...second.raw[0],id:'rowTwo'});multi.reviews.push(...second.reviews.map(x=>({...x,id:'rowTwo'})));
pass('strict role firewall same batch',multi,r=>{assert.equal(r.privateResults.strictEval.length,1);assert.equal(r.privateResults.strictTrain.length,1);assert.equal(r.aggregate.rawRows,2)});
quarantine('partial not eval',f=>f.reviews[0].shortTokens=tokens(t,[8]),'eval_nonstrict',{role:'EVAL'});
quarantine('partial disabled',f=>f.reviews[0].shortTokens=tokens(t,[8]),'partial_disabled',{partial:false});
quarantine('coverage less 8',f=>f.reviews[0].shortTokens=tokens(t,[4]),'partial_low_coverage',{learnable:[1,2,3,4,5,6,7,8]});
quarantine('coverage low relative',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[3,7,11]},'partial_low_coverage',{learnable:lp.slice(0,15)});
quarantine('unlocalized uncertainty',f=>f.reviews[0].confidence='uncertain','unlocalized_uncertainty');
quarantine('high has uncertainty',f=>f.reviews[0].uncertaintyPositions=[4],'high_with_uncertainty');
quarantine('bad confidence',f=>f.reviews[0].confidence='maybe','confidence_invalid');
quarantine('empty token',f=>f.reviews[0].shortTokens=['',t],'token_empty');
quarantine('empty array',f=>f.reviews[0].shortTokens=[],'token_array');
quarantine('malformed high surrogate token',f=>f.reviews[0].shortTokens=['\ud800',t],'token_malformed_utf16');
quarantine('malformed low surrogate token',f=>f.reviews[0].shortTokens=['\udc00',t],'token_malformed_utf16');
quarantine('surface mismatch',f=>f.reviews[0].shortTokens=['different'],'reconstruction');
quarantine('composed not equal decomposed',f=>f.reviews[0].shortTokens=['é',' ','👩‍💻',' ','ก่า','\r\n','ข'],'reconstruction',{text:unicode,role:'EVAL',S:uniTokens,L:uniTokens});
quarantine('mixed whitespace',f=>f.reviews[0].shortTokens=['ก ข'],'whitespace_mixed',{text:'ก ข',role:'EVAL',S:['ก',' ','ข'],L:['ก',' ','ข']});
quarantine('split whitespace run',f=>f.reviews[0].shortTokens=['ก',' ',' ','ข'],'illegal_cut',{text:'ก  ข',role:'EVAL',S:['ก','  ','ข'],L:['ก','  ','ข']});
quarantine('CRLF split',f=>f.reviews[0].shortTokens=['ก','\r','\n','ข'],'illegal_cut',{text:'ก\r\nข',role:'EVAL',S:['ก','\r\n','ข'],L:['ก','\r\n','ข']});
quarantine('cut EGC',f=>f.reviews[0].shortTokens=['e','\u0301'],'illegal_cut',{text:'e\u0301',role:'EVAL'});
quarantine('Thai mark cut',f=>f.reviews[0].shortTokens=['ก','่า'],'illegal_cut',{text:'ก่า',role:'EVAL'});
quarantine('preposed vowel cut',f=>f.reviews[0].shortTokens=['เ','ก'],'illegal_cut',{text:'เก',role:'EVAL'});
quarantine('LONG not subset',f=>f.reviews[0].longTokens=tokens(t,[5]),'non_nested');
quarantine('uncertainty endpoint 0',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[0]},'uncertainty_offsets');
quarantine('uncertainty row end',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[t.length]},'uncertainty_offsets');
quarantine('uncertainty unsorted',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[8,4]},'uncertainty_offsets');
quarantine('uncertainty duplicate',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[4,4]},'uncertainty_offsets');
quarantine('uncertainty Thai illegal',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[1]},'uncertainty_offsets',{text:'เก',role:'EVAL'});
quarantine('uncertainty surrogate interior',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[1]},'uncertainty_offsets',{text:'👩‍💻',role:'EVAL'});
quarantine('uncertainty split whitespace',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[2]},'uncertainty_offsets',{text:'ก  ข',role:'EVAL',S:['ก','  ','ข'],L:['ก','  ','ข']});
quarantine('task union mismatch',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[4];f.reviews[0].shortUncertaintyPositions=[4];f.reviews[0].longUncertaintyPositions=[5]},'uncertainty_union');
quarantine('task offsets illegal',f=>{f.reviews[0].confidence='uncertain';f.reviews[0].uncertaintyPositions=[4];f.reviews[0].shortUncertaintyPositions=[0];f.reviews[0].longUncertaintyPositions=[4]},'task_uncertainty_offsets');
invalid('task optional incomplete',f=>f.reviews[0].shortUncertaintyPositions=[],'review_schema');
invalid('review extra pairing metadata',f=>f.reviews[0].pairFamily='no','review_schema');
invalid('raw extra metadata',f=>f.raw[0].role='TRAIN','raw_row_schema');
invalid('manifest extra field',f=>f.manifest.rows[0].focus=3,'manifest_row_schema');
invalid('manifest wrong role',f=>f.manifest.rows[0].role='OTHER','row_role');
invalid('eval learnable nonempty',f=>f.manifest.rows[0].learnablePositions=[1],'eval_learnable_nonempty',{role:'EVAL'});
invalid('raw high surrogate',f=>f.raw[0].text='\ud800','raw_malformed');
invalid('raw low surrogate',f=>f.raw[0].text='\udc00','raw_malformed');
invalid('raw empty',f=>f.raw[0].text='','raw_malformed');
invalid('raw digest mismatch',f=>f.raw[0].text=t+'ก','raw_hash_mismatch');
invalid('duplicate raw hash',f=>f.manifest.rows.push({...f.manifest.rows[0],id:'otherRow'}),'duplicate_raw_hash');
invalid('duplicate manifest row',f=>f.manifest.rows.push(f.manifest.rows[0]),'manifest_row_duplicate');
invalid('duplicate raw row',f=>f.raw.push(f.raw[0]),'raw_membership');
invalid('missing raw row',f=>f.raw.pop(),'raw_missing');
invalid('missing review',f=>f.reviews.pop(),'review_missing');
invalid('duplicate review',f=>f.reviews.push(f.reviews[0]),'review_duplicate');
invalid('unassigned reviewer',f=>f.reviews[0].reviewerId='unexpected','review_membership');
invalid('review unknown id',f=>f.reviews[0].id='unexpected','review_membership');
invalid('same reviewer assigned twice',f=>f.manifest.rows[0].reviewerIds=['reviewerA','reviewerA'],'assignment_reviewers');
invalid('duplicate registry reviewer',f=>f.manifest.reviewerIds.push('reviewerA'),'reviewer_registry_duplicate');
invalid('unused registry reviewer',f=>f.manifest.reviewerIds.push('reviewerC'),'unused_reviewer');
invalid('manifest independent assignment missing',f=>f.manifest.attestations.reviewerAssignmentsIndependent=false,'attestation_failed');
invalid('learnable duplicate',f=>f.manifest.rows[0].learnablePositions=[1,1],'learnable_offsets');
invalid('learnable unsorted',f=>f.manifest.rows[0].learnablePositions=[2,1],'learnable_offsets');
invalid('learnable Thai illegal',f=>f.manifest.rows[0].learnablePositions=[1],'learnable_offsets',{text:'เก',learnable:[]});
invalid('learnable whitespace edge',f=>f.manifest.rows[0].learnablePositions=[1],'learnable_whitespace_edge',{text:'ก ข',learnable:[],S:['ก',' ','ข'],L:['ก',' ','ข']});
console.log(JSON.stringify({syntheticOnly:true,tests:success+reject,successCases:success,rejectionCases:reject,allPassed:true,realDataAccessed:false}));
