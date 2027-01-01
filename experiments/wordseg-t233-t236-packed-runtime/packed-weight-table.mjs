// Lossless in-memory packing for the Payank 8-symbol rANS weight asset.
// This module does not contain model weights, data, file paths, or I/O.
const HEADER_BYTES = 32;
const SCALE_BITS = 12;
const SCALE = 1 << SCALE_BITS;
const RANS_L = 1 << 23;

/**
 * Decode the existing 8-symbol rANS format directly into an indexed packed table.
 * Format: 8 signed codebook values, u32 symbol count, 8 u16 frequencies,
 * u32 rANS state, then renormalization bytes. All integers little endian.
 *
 * @param {Uint8Array} src existing rANS asset
 * @param {object} [opts]
 * @param {'nibble'|'threebit'} [opts.mode='nibble']
 * @param {number} [opts.expectedCount] optional exact model table size check
 * @returns {{packed:Uint8Array, levels:Int8Array, mode:string, count:number}}
 */
export function decodePackedRans8(src, {mode = 'nibble', expectedCount} = {}) {
  if (!(src instanceof Uint8Array) || src.byteLength < HEADER_BYTES) {
    throw new Error('Invalid rANS asset');
  }
  if (mode !== 'nibble' && mode !== 'threebit') {
    throw new Error('Unsupported packing mode');
  }
  const view = new DataView(src.buffer, src.byteOffset, src.byteLength);
  const count = view.getUint32(8, true);
  if (!count || (expectedCount !== undefined && count !== expectedCount)) {
    throw new Error('Unexpected weight count');
  }

  // Copy the 8 bytes rather than retaining a view into the compressed asset.
  const levels = new Int8Array(src.buffer, src.byteOffset, 8).slice();
  const freq = new Uint16Array(8);
  const cum = new Uint16Array(8);
  const table = new Uint8Array(SCALE);
  let total = 0;
  for (let symbol = 0; symbol < 8; symbol++) {
    const f = view.getUint16(12 + 2 * symbol, true);
    if (!f || total + f > SCALE) throw new Error('Invalid rANS frequency');
    freq[symbol] = f;
    cum[symbol] = total;
    table.fill(symbol, total, total + f);
    total += f;
  }
  if (total !== SCALE) throw new Error('Invalid rANS frequency sum');

  const packed = new Uint8Array(Math.ceil(count * (mode === 'nibble' ? 4 : 3) / 8));
  let state = view.getUint32(28, true);
  let cursor = HEADER_BYTES;

  // Decode *symbol IDs*, not signed weight values, directly into packed bytes.
  // No transient or retained dense decoded table is created.
  for (let i = 0; i < count; i++) {
    const slot = state & (SCALE - 1);
    const symbol = table[slot];
    if (mode === 'nibble') {
      packed[i >>> 1] |= symbol << ((i & 1) << 2);
    } else {
      const bit = i * 3;
      const offset = Math.floor(bit / 8);
      const shift = bit & 7;
      packed[offset] |= symbol << shift;
      if (shift > 5) packed[offset + 1] |= symbol >>> (8 - shift);
    }

    state = freq[symbol] * (state >>> SCALE_BITS) + slot - cum[symbol];
    while (state < RANS_L) {
      if (cursor >= src.byteLength) throw new Error('Truncated rANS asset');
      state = state * 256 + src[cursor++];
    }
  }
  if (cursor !== src.byteLength || state !== RANS_L) {
    throw new Error('Invalid rANS terminal state');
  }
  return {packed, levels, mode, count};
}

/**
 * Create the hot-loop accessor. A dense Int8Array is still accepted for
 * existing createModel callers; production initialization should use the
 * packed object to avoid retaining a dense table. Validate size at init,
 * not inside each lookup; feature-hash indices are already bounded.
 */
export function makeWeightLookup(weights, expectedCount) {
  if (weights instanceof Int8Array) {
    if (weights.length !== expectedCount) throw new Error('Dense weight size');
    return i => weights[i];
  }
  const {packed, levels, mode, count} = weights ?? {};
  if (!(packed instanceof Uint8Array) || !(levels instanceof Int8Array) ||
      levels.length !== 8 || count !== expectedCount ||
      (mode !== 'nibble' && mode !== 'threebit') ||
      packed.length !== Math.ceil(count * (mode === 'nibble' ? 4 : 3) / 8)) {
    throw new Error('Packed weight size');
  }

  if (mode === 'nibble') {
    return i => levels[(packed[i >>> 1] >>> ((i & 1) << 2)) & 7];
  }
  return i => {
    const bit = i * 3;
    const offset = bit >>> 3;
    const shift = bit & 7;
    return levels[((packed[offset] >>> shift) |
      (shift > 5 ? packed[offset + 1] << (8 - shift) : 0)) & 7];
  };
}
