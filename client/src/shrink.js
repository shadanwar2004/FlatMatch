// Turns any photo into a small JPEG (max 1280 px). Redrawing it also removes hidden data such as GPS position.
export async function shrinkImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Choose a photo (JPG or PNG)');
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error('This photo type cannot be used. Choose a JPG or PNG.'); }
  for (const [max, q] of [[1280, 0.8], [1024, 0.7], [800, 0.6], [600, 0.5]]) {
    const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bitmap.width * k); c.height = Math.round(bitmap.height * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bitmap, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', q);
    if (url.length * 0.75 < 600 * 1024) return url;
  }
  throw new Error('This photo is too large. Choose a smaller one.');
}
