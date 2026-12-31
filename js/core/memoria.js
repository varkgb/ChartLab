/* memoria.js: cargar ANTES de guardado.js */

/* Audio decodificado a 32 kHz: ocupa menos RAM que a 44,1 o 48 kHz */
const decodificar = a => new OfflineAudioContext(2, 1, 32000).decodeAudioData(a);

/* Al borrar o reemplazar un personaje, libera sus bitmaps al instante */
class MediaMap extends Map {
  static cerrar(m) {
    if (!m) return;
    m.img?.close();
    for (const a of m.anims) a.img?.close();
  }
  set(k, v) {
    const viejo = this.get(k);
    if (viejo && viejo !== v) MediaMap.cerrar(viejo);
    return super.set(k, v);
  }
  delete(k) {
    MediaMap.cerrar(this.get(k));
    return super.delete(k);
  }
  clear() {
    this.forEach(m => MediaMap.cerrar(m));
    super.clear();
  }
}

/* Miniaturas de 64x64: solo al entrar en pantalla y de una en una */
const miniPend = new Map();
let miniCola = Promise.resolve();
const miniOjo = new IntersectionObserver(vistos => {
  for (const { target, isIntersecting } of vistos) {
    if (!isIntersecting) continue;
    miniOjo.unobserve(target);
    miniCola = miniCola.then(() => pintarMini(target));
  }
}, { rootMargin: '150px' });

async function pintarMini(cn) {
  const blob = miniPend.get(cn);
  miniPend.delete(cn);
  if (!blob || !cn.isConnected) return;
  try {
    const b = await createImageBitmap(blob),
      k = Math.min(1, 64 / b.width, 64 / b.height),
      w = b.width * k, h = b.height * k;
    cn.getContext('2d').drawImage(b, (64 - w) / 2, (64 - h) / 2, w, h);
    b.close();
  } catch (e) { /* no es una imagen legible */ }
}

function miniatura(cont, blob) {
  /* olvida las pendientes de ventanas ya cerradas */
  for (const c of miniPend.keys()) if (!c.isConnected) {
    miniOjo.unobserve(c);
    miniPend.delete(c);
  }
  const cn = document.createElement('canvas');
  cn.width = cn.height = 64;
  /* anula el estilo global de canvas de estilos.css */
  cn.style.cssText = 'position:static;width:64px;height:64px;min-height:0;aspect-ratio:1;flex:none;align-self:flex-start;touch-action:auto;background:#8884;border-radius:8px';
  cont.append(cn);
  miniPend.set(cn, blob);
  miniOjo.observe(cn);
  return cn;
}
