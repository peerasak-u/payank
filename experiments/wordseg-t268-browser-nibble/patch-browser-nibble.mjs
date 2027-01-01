// Source-only patch for the staged dense browser loader that embeds the
// 8-symbol rANS decoder and scalar hashed-weight lookup. No model data/I/O.
export function patchDenseBrowserLoader(input) {
  let code = input;
  function once(from, to) {
    if (code.split(from).length !== 2) throw Error('Unexpected loader source');
    code = code.replace(from, to);
  }
  // Replace the dense table assertion and scalar signed-weight lookup only.
  once(
    'if(t.length!==L+1)throw Error("dense int8 size");let n=e=>t[e];',
    'if(!(t.packed instanceof Uint8Array)||t.packed.length!==((L+1)>>>1)||!(t.levels instanceof Int8Array)||t.levels.length!==8)throw Error("nibble size");let n=e=>t.levels[(t.packed[e>>>1]>>>((e&1)<<2))&7];'
  );
  // The existing load function already fetches the unchanged rANS bytes.
  const start = code.indexOf('return Q(cfg,function(e){let t=new DataView(e.buffer,e.byteOffset,e.byteLength)');
  const endMarker = '}(packed))}export{load};';
  const end = code.indexOf(endMarker, start);
  if (start < 0 || end < 0 || code.indexOf(endMarker, end + 1) !== -1) {
    throw Error('Unexpected inline decoder source');
  }
  const oldDecoder = code.slice(start, end + endMarker.length);
  if (!oldDecoder.includes('n!==1<<20') || !oldDecoder.includes('f[t]=o[i]')) {
    throw Error('Unexpected decoder format');
  }
  once(oldDecoder, 'return Q(cfg,decodePackedWeights(packed))}export{load,decodePackedWeights};');
  // Direct nibble decoder: exact same rANS symbol IDs and state transitions,
  // two codes per byte, independent 8-byte signed codebook (no dense buffer).
  code += `
export function decodePackedWeights(src) {
  if (!(src instanceof Uint8Array) || src.length < 32) throw Error("packed8 size");
  const d = new DataView(src.buffer, src.byteOffset, src.byteLength);
  const n = d.getUint32(8, true);
  if (n !== 1 << 20) throw Error("packed8 size");
  const freq = new Uint16Array(8), cum = new Uint16Array(8), table = new Uint8Array(4096);
  const levels = new Int8Array(src.buffer, src.byteOffset, 8).slice();
  let total = 0;
  for (let i = 0; i < 8; i++) {
    const f = d.getUint16(12 + 2*i, true);
    if (!f || total + f > 4096) throw Error("freq");
    freq[i] = f; cum[i] = total; table.fill(i, total, total+f); total += f;
  }
  if (total !== 4096) throw Error("freq sum");
  let state = d.getUint32(28, true), cursor = 32;
  const packed = new Uint8Array(n >>> 1);
  for (let i = 0; i < n; i++) {
    const m = state & 4095, symbol = table[m];
    packed[i >>> 1] |= symbol << ((i & 1) << 2);
    state = freq[symbol] * (state >>> 12) + m - cum[symbol];
    while (state < 1 << 23) {
      if (cursor >= src.length) throw Error("truncated");
      state = state*256 + src[cursor++];
    }
  }
  if (cursor !== src.length || state !== 1 << 23) throw Error("rans end");
  return {packed, levels};
}
`;
  // Export once only (function declaration itself is exported).
  code = code.replace('export{load,decodePackedWeights};','export{load};');
  if (code.includes('node:') || code.includes('dense int8 size')) throw Error('unexpected Node/dense residue');
  return code;
}
