const T = "[่้๊๋]?";
export const FRAMES = [
    { id: "เอียะ", leading: "เ", afterOnset: `ี${T}ยะ`, coda: "none", score: 10 },
    { id: "เอีย", leading: "เ", afterOnset: `ี${T}ย`, coda: "optional", score: 12 },
    { id: "เอือะ", leading: "เ", afterOnset: `ื${T}อะ`, coda: "none", score: 10 },
    { id: "เอือ", leading: "เ", afterOnset: `ื${T}อ`, coda: "optional", score: 12 },
    { id: "เอาะ", leading: "เ", afterOnset: `${T}าะ`, coda: "none", score: 9 },
    { id: "เออะ", leading: "เ", afterOnset: `${T}อะ`, coda: "none", score: 9 },
    { id: "เอา", leading: "เ", afterOnset: `${T}า`, coda: "none", score: 8 },
    { id: "เออ", leading: "เ", afterOnset: `${T}อ`, coda: "optional", score: 8 },
    { id: "เออ-ปิด", leading: "เ", afterOnset: `ิ${T}`, coda: "required", score: 8 },
    { id: "เอะ-ปิด", leading: "เ", afterOnset: `็${T}`, coda: "required", score: 9 },
    { id: "แอะ-ปิด", leading: "แ", afterOnset: `็${T}`, coda: "required", score: 9 },
    { id: "เอะ", leading: "เ", afterOnset: `${T}ะ`, coda: "none", score: 8 },
    { id: "แอะ", leading: "แ", afterOnset: `${T}ะ`, coda: "none", score: 8 },
    { id: "โอะ", leading: "โ", afterOnset: `${T}ะ`, coda: "none", score: 8 },
    { id: "เอ", leading: "เ", afterOnset: T, coda: "optional", score: 7 },
    { id: "แอ", leading: "แ", afterOnset: T, coda: "optional", score: 7 },
    { id: "โอ", leading: "โ", afterOnset: T, coda: "optional", score: 7 },
    { id: "ไอ-ย", leading: "ไ", afterOnset: T + "ย", coda: "none", score: 9 },
    { id: "ไอ", leading: "ไ", afterOnset: T, coda: "none", score: 8 },
    { id: "ใอ", leading: "ใ", afterOnset: T, coda: "none", score: 8 },
    { id: "อัวะ", leading: "", afterOnset: `ั${T}วะ`, coda: "none", score: 10 },
    { id: "อัว", leading: "", afterOnset: `ั${T}ว`, coda: "optional", score: 9 },
    { id: "อัว-ปิด", leading: "", afterOnset: `${T}ว`, coda: "required", score: 7 },
    { id: "อำ", leading: "", afterOnset: `${T}(?:ำ|ํา)`, coda: "none", score: 9 },
    { id: "อะ", leading: "", afterOnset: `${T}ะ`, coda: "none", score: 8 },
    { id: "อะ-ปิด", leading: "", afterOnset: `ั${T}`, coda: "required", score: 8 },
    { id: "อา", leading: "", afterOnset: `${T}า`, coda: "optional", score: 7 },
    { id: "ออ", leading: "", afterOnset: `${T}อ`, coda: "optional", score: 7 },
    ...["ิ", "ี", "ึ", "ื", "ุ", "ู"].map((v) => ({ id: "อ" + v, leading: "", afterOnset: v + T, coda: "optional", score: 7 })),
    { id: "อือ", leading: "", afterOnset: `ื${T}อ`, coda: "none", score: 9 },
    { id: "ออ-ปิด", leading: "", afterOnset: `็${T}`, coda: "optional", score: 6 },
    { id: "สระแฝง-ปิด", leading: "", afterOnset: T, coda: "required", score: 4 },
    { id: "สระแฝง-เปิด", leading: "", afterOnset: T, coda: "none", score: 1 },
];
/** Familiar onset clusters, including ห นำ and conventional written clusters.
 * Oblique multi-syllabic clusters (e.g. สน, ขน) are not collapsed here.
 */
export const INITIAL_PAIR = /^(?:[กขคตปพ]ร|[กขคปพ]ล|[กขค]ว|ห[งญนมยรลว]|อย|ทร|[จซศส]ร)$/u;
const CONSONANT = /[ก-ฮ]/u;
const FINAL = "(?:ตร|ทร|ชร|รถ|หม|[กขคฆงจชซฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสฬญ])";
const SILENT = "[ก-ฮ]{1,2}[ิุ]?์";
export const THAI_SPELLING = /[ก-ฮะ-ฺเ-ไๅ็-๎]/u;
export const ATTACHED_MARK = /[ะ-ฺๅ็-๎]/u;
export const LEADING = /[เ-ไ]/u;
const compiled = [];
for (const frame of FRAMES) {
    for (const pair of [false, true]) {
        for (const closed of frame.coda === "optional" ? [false, true] : [frame.coda === "required"]) {
            for (const silent of [false, true]) {
                // Score only grammar-frame properties, once when compiling.
                const implicit = frame.id.startsWith("สระแฝง");
                const score = frame.score + (closed ? (implicit ? -1 : 2) : 0) + (pair ? (implicit ? 2 : 1) : 0) + (silent ? 1 : 0);
                const toneCodaPenalty = closed && !implicit ? 1 : 0;
                compiled.push({ frame, pair, closed, silent, score, toneCodaPenalty, regex: new RegExp(frame.leading + "(?<onset>[ก-ฮ]" + (pair ? "[ก-ฮ]" : "") + ")" + frame.afterOnset +
                        (closed ? "(?<coda>" + FINAL + ")" : "") + (silent ? "(?<silent>" + SILENT + ")" : ""), "uy") });
            }
        }
    }
}
// Compile a conservative dispatch table. It only omits regexes that cannot
// match the first required post-onset character; original regexes/scores/order retained.
const leadGroups = new Map(), singleDispatch = new Map();
const accepts = (c, x) => {
    const p=c.frame.afterOnset;
    if(!p.startsWith(T)) return p[0]===x;
    const rest=p.slice(T.length);
    if(/[่้๊๋]/u.test(x)) return true;
    if(!rest) return !c.closed&&!c.silent || CONSONANT.test(x);
    if(rest==='(?:ำ|ํา)') return x==='ำ'||x==='ํ';
    return rest[0]===x;
};
for(const lead of ['', 'เ','แ','โ','ใ','ไ']){
    const g=compiled.filter(c=>c.frame.leading===lead);leadGroups.set(lead,g);
    for(let i=0;i<=128;i++){
        const x=i===128?'':String.fromCharCode(0x0e00+i);
        singleDispatch.set(lead+'|'+x,g.filter(c=>!c.pair&&accepts(c,x)));
    }
}
/** All structurally possible spans beginning at start; no dictionary lookup. */
export function candidates(text, start) {
    const result = [];
    const onsetIndex = start + (LEADING.test(text[start] ?? "") ? 1 : 0);
    if (!CONSONANT.test(text[onsetIndex] ?? ""))
        return result;
    const canPair = INITIAL_PAIR.test(text.slice(onsetIndex, onsetIndex + 2));
    const lead=onsetIndex!==start?text[start]:"", x=text[onsetIndex+1]??"", y=text[onsetIndex+2]??"";
    const group=canPair?leadGroups.get(lead):singleDispatch.get(lead+'|'+x)??leadGroups.get(lead).filter(c=>!c.pair&&accepts(c,x));
    for (const c of group) {
        if(canPair&&!accepts(c,c.pair?y:x))continue;
        c.regex.lastIndex = start;
        const m = c.regex.exec(text);
        if (!m)
            continue;
        const end = c.regex.lastIndex;
        // A tone/vowel/cancellation mark must stay with its base. Do not consume
        // the onset of an explicitly marked following syllable as a coda,
        // except as a competing silent-vowel spelling candidate.
        if (ATTACHED_MARK.test(text[end] ?? "")) {
            const g = m.groups;
            const mark = text[end];
            if (!c.frame.id.startsWith("สระแฝง") && g.coda && !g.silent && !/[่้๊๋]/u.test(m[0]) && (mark === "ิ" || mark === "ุ") &&
                !ATTACHED_MARK.test(text[end + 1] ?? "")) {
                // Compete with the normal split. Required codas and rarer Indic
                // spellings provide structural evidence, not pronunciation proof.
                const learned = /[ญฎฏฐฑฒณธภศษฬ]/u;
                const next = end + 1;
                const bonus = (c.frame.coda === "required" ? -5 : /[ตทถ]/u.test(g.coda) ? -6 : -8)
                    + (learned.test(g.onset) ? 8 : 0)
                    - (learned.test(text[next] ?? "") || INITIAL_PAIR.test(text.slice(next, next + 2)) ? 4 : 0);
                result.push({ end: end + 1, score: c.score + bonus, onset: g.onset, vowel: c.frame.id, coda: g.coda, tone: null, silent: mark, rule: c.frame.id });
            }
            continue;
        }
        if (text[end] === "ำ")
            continue;
        const g = m.groups;
        const tone = m[0].match(/[่้๊๋]/u)?.[0] ?? null;
        result.push({ end, score: c.score - (tone ? c.toneCodaPenalty : 0), onset: g.onset, vowel: c.frame.id, coda: g.coda ?? null, tone, silent: g.silent ?? "", rule: c.frame.id });
    }
    return result;
}
/** Analyze a single complete spelling; null if no grammar frame covers it. */
export function analyzeSyllable(text) {
    const best = candidates(text, 0).filter(c => c.end === text.length).sort((a, b) => b.score - a.score)[0];
    if (!best)
        return null;
    const { end: _end, score: _score, ...analysis } = best;
    return analysis;
}
