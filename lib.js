// Lógica sin interfaz: validar la cola y contar caracteres.

const MEDIA = /^[\w][\w .-]*\.(png|jpe?g|webp|gif|mp4|mov|webm)$/i;
const VIDEO = /\.(mp4|mov|webm|gif)$/i;

/** GIF cuenta como video porque al copiarlo se perdería la animación. */
export const isVideo = (name) => VIDEO.test(name);

/** Devuelve los borradores válidos y cuántos se saltaron. */
export function parseQueue(data) {
  if (!Array.isArray(data)) return null;
  const seen = new Set();
  const drafts = [];
  for (const d of data) {
    const ok =
      d && typeof d.id === 'string' && d.id && !seen.has(d.id) &&
      typeof d.text === 'string' && d.text.trim() &&
      (d.media == null || (typeof d.media === 'string' && MEDIA.test(d.media)));
    if (!ok) continue;
    seen.add(d.id);
    drafts.push({ id: d.id, text: d.text, media: d.media ?? null, note: typeof d.note === 'string' ? d.note : '' });
  }
  return { drafts, skipped: data.length - drafts.length };
}

/**
 * Cuenta como X: los enlaces valen 23, los emojis 2 y casi todo el alfabeto
 * latino 1. Es una aproximación; el contador de X tiene la última palabra.
 */
export function weight(text) {
  let n = 0;
  const rest = text.normalize('NFC').replace(/https?:\/\/[^\s]+/g, () => { n += 23; return ''; });
  for (const { segment } of new Intl.Segmenter().segment(rest)) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(segment)) { n += 2; continue; }
    for (const ch of segment) {
      const c = ch.codePointAt(0);
      const light = c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247);
      n += light ? 1 : 2;
    }
  }
  return n;
}

export const intentUrl = (text) => 'https://x.com/intent/tweet?text=' + encodeURIComponent(text);
