# Exact packed weight lookup (source-only experiment)

This helper is applicable to a word-boundary runtime that already loads the 8-symbol
rANS weight asset, decodes it to a dense `Int8Array`, and adds signed weights at
hashed feature indices. It does not change model parameters, training, boundaries,
thresholds, arithmetic, or the rANS disk format.

## Recommended integration: nibble

In the model's lazy initialization, replace the dense rANS decoder with the packed
decoder:

```js
import {decodePackedRans8} from './packed-weight-table.mjs';
// expectedCount must be the existing hashed table width, e.g. MASK + 1.
const weights = decodePackedRans8(existingRansAsset, {
  mode: 'nibble',
  expectedCount: MASK + 1
});
const model = createModel(existingConfig, weights);
```

In the backbone's `createModel(config, weights)`, replace the dense-array assertion
and scalar lookup `const w = i => weights[i]` with:

```js
import {makeWeightLookup} from './packed-weight-table.mjs';
const w = makeWeightLookup(weights, MASK + 1);
```

Leave all feature extraction, integer accumulation, scale/bias, Float32 output,
threshold, and post-processing unchanged. Existing callers supplying dense
`Int8Array` still work. The production lazy loader must pass the packed object;
do not call the original dense decoder first.

## Optional 3-bit mode

Use `mode: 'threebit'` only when the smaller table is worth a potentially slower
lookup. For 1,048,576 weights:

| Representation | Index/value buffer | Codebook | Retained weight-table bytes |
|---|---:|---:|---:|
| Dense signed byte | 1,048,576 | included | 1,048,576 |
| Nibble (recommended) | 524,288 | 8 | 524,296 |
| Threebit (optional) | 393,216 | 8 | 393,224 |

The packed representation holds the same codebook symbol index used by the rANS
decoder. A lookup maps exactly that symbol to its original signed value. Nibble
uses two symbols per byte; threebit uses bit offsets and reads a second byte only
when a symbol straddles two bytes. The rANS disk asset is unchanged. Only the
runtime implementation size can change. The buffers above are the retained
weight tables, not total process RAM or initialization peak.

## Verification and applicability

Run the source-only synthetic test using:

```sh
node test-packed-weight-table.mjs
```

The test generates a small deterministic artificial rANS asset from a synthetic
codebook, exercises both packing modes (including cross-byte and non-byte-aligned
symbol counts), verifies codebook values and table bytes for every index, tests
dense compatibility, malformed inputs, and confirms no view into the compressed
input remains.

Before replacing a production runtime, verify all decoded weights against the
existing dense decoder, exact Float32 scores for legal boundaries, complete
tokenization parity including post-processing, and interleaved latency on fixed
historical raw texts. Keep the stored-size and retained-table-size metrics
separate. Repack/rebundle the runtime using the application's existing build
process. This source-only helper is suitable for preserving the experiment; it
contains no model data or benchmark text.

Nibble is preferred when latency matters. Threebit is an optional trade-off,
not an unconditional speed improvement.
