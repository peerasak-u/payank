import { pairWeights } from "./context.js";
import { spellingPrior } from "./lexicon.js";
import { candidates, THAI_SPELLING, ATTACHED_MARK, LEADING, INITIAL_PAIR } from "./phonology.js";
export { analyzeSyllable, FRAMES } from "./phonology.js";
const UNKNOWN_COST = -24;
const SPAN_COST = 6.5;
function unknownEnd(s, i) {
    let end = i + 1;
    if (LEADING.test(s[i] ?? "") && end < s.length && /[ก-ฮ]/u.test(s[end]))
        end++;
    while (end < s.length && ATTACHED_MARK.test(s[end]))
        end++;
    return end;
}
function span(text, start, end, c) {
    if (!c)
        return { text: text.slice(start, end), start, end, kind: "unknown", analysis: null };
    const { score: _score, end: _end, ...analysis } = c;
    return { text: text.slice(start, end), start, end, kind: "syllable", analysis };
}
/** Local boundary priors applied only by global decoding; no added grammar edges. */
function boundaryScore(text, c) {
    const implicit = c.rule.startsWith("สระแฝง");
    let score = !implicit && c.onset.length === 2 ? .5 : 0;
    if (c.rule === "สระแฝง-ปิด") {
        if (/^[งญณฬ]$/u.test(c.onset))
            score -= 1;
        if (!c.silent && /^[ขฆฎฏฐฑฒณถธผฝฟภศษฬญ]$/u.test(c.coda ?? ""))
            score -= 1;
    }
    if (!c.coda || c.coda.length !== 1 || c.silent)
        return score;
    const a = text[c.end] ?? "", b = text[c.end + 1] ?? "";
    // Do not steal the first consonant of a cluster with a written vowel.
    if (INITIAL_PAIR.test(c.coda + a) && /[ะัิีึืุู็]/u.test(b))
        score -= 1;
    // Keep an ordinary coda before the unpaired consonants of the next unit.
    if (!implicit && /^[กดบงนมยวรล]$/u.test(c.coda) && /[ก-ฮ]/u.test(a) && /[ก-ฮ]/u.test(b) && !INITIAL_PAIR.test(a + b))
        score += .5;
    return score;
}
function thaiRun(text, base, strategy, spanPenalty, useLexicon) {
    const n = text.length;
    const scores = new Float64Array(n + 1).fill(-Infinity);
    scores[n] = 0;
    const choice = new Array(n).fill(null);
    const next = new Int32Array(n);
    // Dynamic program chooses the highest scoring *whole path*; tie break by
    // shorter span for deterministic results. Candidate length is bounded.
    for (let i = n - 1; i >= 0; i--) {
        const fallback = unknownEnd(text, i);
        scores[i] = UNKNOWN_COST + scores[fallback];
        next[i] = fallback;
        for (const c of candidates(text, i)) {
            const value = c.score - spanPenalty + (strategy === "global" ? boundaryScore(text, c) + (useLexicon ? spellingPrior(text.slice(i, c.end)) : 0) + scores[c.end] : 0);
            const best = choice[i];
            const prev = strategy === "global" ? scores[i] : best ? best.score - spanPenalty : -Infinity;
            if (value > prev || (value === prev && c.end < next[i])) {
                scores[i] = value;
                choice[i] = c;
                next[i] = c.end;
            }
        }
    }
    const out = [];
    for (let i = 0; i < n;) {
        const end = next[i];
        const item = span(text, i, end, choice[i] ?? null);
        out.push({ ...item, start: item.start + base, end: item.end + base });
        i = end;
    }
    return out;
}
function contextRun(text, base, spanPenalty) {
    const n = text.length;
    const best = new Array(n + 1);
    const states = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
        const end = unknownEnd(text, i);
        const fallback = { candidate: null, end, spelling: "", value: UNKNOWN_COST + (best[end]?.value ?? 0), next: best[end] };
        const edges = [fallback];
        let winner = fallback;
        // Distinct candidates ending at the same offset have identical spellings
        // and identical context scores; only their structural analyses differ.
        for (const c of candidates(text, i)) {
            const spelling = text.slice(i, c.end);
            const pairs = pairWeights[spelling];
            let next = best[c.end], suffix = next?.value ?? 0;
            if (pairs && c.end < n) {
                suffix = -Infinity;
                for (const d of states[c.end]) {
                    const v = d.value + (pairs[d.spelling] ?? 0) / 2;
                    if (v > suffix || (v === suffix && d.end < next.end)) {
                        suffix = v;
                        next = d;
                    }
                }
            }
            const value = c.score - spanPenalty + boundaryScore(text, c) + spellingPrior(spelling) + suffix;
            const old = edges.findIndex(d => d.candidate !== null && d.end === c.end);
            if (old !== -1 && edges[old].value >= value)
                continue;
            const edge = { candidate: c, end: c.end, spelling, value, next };
            if (old === -1)
                edges.push(edge);
            else
                edges[old] = edge;
            if (value > winner.value || (value === winner.value && c.end < winner.end))
                winner = edge;
        }
        states[i] = edges;
        best[i] = winner;
    }
    const out = [];
    let start = 0;
    for (let c = best[0]; c; c = c.next) {
        const item = span(text, start, c.end, c.candidate);
        out.push({ ...item, start: item.start + base, end: item.end + base });
        start = c.end;
    }
    return out;
}
/**
 * Lossless Thai orthographic syllable spans. Non-Thai text (including
 * punctuation, ASCII, emoji and Thai digits) remains untouched in contiguous
 * other spans. Unrecognized spellings stay visible as unknown.
 */
export function segment(text, options = {}) {
    const spanPenalty = options.spanPenalty ?? SPAN_COST;
    if (!Number.isFinite(spanPenalty) || spanPenalty < 0 || spanPenalty > 24)
        throw new RangeError("spanPenalty must be between 0 and 24");
    const out = [];
    let start = 0;
    while (start < text.length) {
        const thai = THAI_SPELLING.test(text[start]);
        let end = start + 1;
        while (end < text.length && THAI_SPELLING.test(text[end]) === thai)
            end++;
        if (thai) {
            const run = text.slice(start, end);
            const contextual = options.strategy !== "greedy" && options.lexicon !== false && options.context !== false;
            out.push(...(contextual ? contextRun(run, start, spanPenalty) : thaiRun(run, start, options.strategy ?? "global", spanPenalty, options.lexicon !== false)));
        }
        else
            out.push({ text: text.slice(start, end), start, end, kind: "other", analysis: null });
        start = end;
    }
    return out;
}
export function tokenize(text, options = {}) {
    return segment(text, options).map(x => x.text);
}
/** UTF-16 end offsets of Thai syllable spans, suitable for char-level tagging.
 * Unknowns and non-Thai spans are deliberately not claimed as syllables.
 */
export function syllableBoundaries(text, options = {}) {
    return segment(text, options).filter(s => s.kind === "syllable").map(s => s.end);
}
