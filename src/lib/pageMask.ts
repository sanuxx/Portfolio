/** Book pages travel scrambled, so that what a browser stores or shows in its network list is not a picture.
 *  This only keeps honest people honest: whatever a screen can show, a determined person can copy. */
export function mask(data: Uint8Array, page: number) {
  let k = (page * 2654435761) >>> 0 || 1;
  for (let i = 0; i < data.length; i++) {
    k ^= k << 13;
    k ^= k >>> 17;
    k ^= k << 5;
    data[i] ^= k & 255;
  }
  return data;
}
