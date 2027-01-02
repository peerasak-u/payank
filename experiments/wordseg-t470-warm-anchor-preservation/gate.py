import json
J=lambda p:json.load(open(p))
r=J('result-aggregate.json')['results'];b=r['F0'];pack=J('pack-aggregate.json')['arms'];sp=J('speed-aggregate.json')['models'];g={}
for seed in (6101,7103):
 a=r[f'A-s{seed}-ep4'];h=r[f'H-s{seed}-ep4'];name=f'A-s{seed}-ep4'
 g[str(seed)]={'newTrustedDelta':a['new']['trustedGapF1']-b['new']['trustedGapF1'],'newWordDelta':a['new']['wordF1']-b['new']['wordF1'],'oldWordDelta':a['old']['wordF1']-b['old']['wordF1'],'oldAgreement':a['old']['baselineNativeDecisionAgreement'],'oldAgreementDeltaVsH':a['old']['baselineNativeDecisionAgreement']-h['old']['baselineNativeDecisionAgreement'],'oldSafety':a['old']['extra']<=b['old']['extra'] and a['old']['miss']<=b['old']['miss'],'sizePass':pack[name]['within100k'],'speedRatio':sp[name]/sp['F0']}
for v in g.values():v['pass']=v['newTrustedDelta']>=1 and v['newWordDelta']>=0 and v['oldWordDelta']>=-.1 and v['oldAgreement']>=99 and v['oldAgreementDeltaVsH']>=.5 and v['oldSafety'] and v['sizePass'] and v['speedRatio']<=1.25
out={'bySeed':g,'pass':all(v['pass']for v in g.values()),'fitOnly':True}
json.dump(out,open('gate-aggregate.json','x'),indent=2);print(out)
