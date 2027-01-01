# Nibble browser loader patch (source-only)

The `patch-browser-nibble.mjs` module exports `patchDenseBrowserLoader(input)`.
It accepts the existing browser loader's JavaScript source text and returns a
modified source string. It performs no I/O and contains no example text,
model weights, paths, or private IDs.

This patch is deliberately narrow and version-specific: it checks the
existing minified dense backbone accessor and inline 8-symbol rANS decoder
signatures, and fails closed if they do not match. It preserves the lazy HTTP
loader, public `load`/returned `tokenize` interface, feature scores, config,
abbreviation assets, and threshold. It replaces the dense decoder with two
symbol IDs per byte and a copied signed codebook; the hashed index lookup
maps back to precisely the original signed value. The additional exported
`decodePackedWeights` is a diagnostic pure decoder.

The original weight asset, configuration and abbreviation asset must be
copied unchanged. Re-run all-weight exact decode, exact Float32 boundary
scores, tokenization parity, and frontend smoke before adopting the adapter.
The browser's raw uncompressed asset size and retained weight-table bytes
are distinct metrics. This patch does not claim browser speed, total process
RAM, or release approval.
