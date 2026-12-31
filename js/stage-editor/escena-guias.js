/* ---------- botones de mecánicas a la vista en el editor de escena ---------- */
/* La hitbox de Retry/muerte NO se muestra aquí: solo las de mecánicas (atacar, esquivar, etc.) */
let guiaVer = true, guiaSel = null, guiaDrag = null;
const guias = () => {
  if (!guiaVer) return [];
  return Object.keys(MEC).filter(activa).map(k => ({ k, h: mecCfg(k) }));
};
function dibujarGuias(c) {
  for (const { k, h } of guias()) {
    pintarBoton(c, k, performance.now());
    c.strokeStyle = k === guiaSel ? '#ffd23f' : '#f00';
    c.lineWidth = k === guiaSel ? 5 : 2;
    c.strokeRect(h.x, h.y, h.w, h.h);
  }
}
$('sc').addEventListener('pointerdown', e => {
  if (!editing) return;
  const [x, y] = point(e), g = guias().reverse().find(({ h }) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
  if (!g) {
    if (guiaSel) {
      guiaSel = null;
      dirty = true;
    }
    return;
  }
  e.stopImmediatePropagation();
  e.preventDefault();
  sc.setPointerCapture(e.pointerId);
  guiaSel = g.k;
  guiaDrag = { h: g.h, dx: g.h.x - x, dy: g.h.y - y };
  sel = null;
  bar();
  dirty = true;
}, true);
$('sc').addEventListener('pointermove', e => {
  if (!guiaDrag) return;
  const [x, y] = point(e);
  guiaDrag.h.x = x + guiaDrag.dx;
  guiaDrag.h.y = y + guiaDrag.dy;
  dirty = true;
});
for (const n of ['pointerup', 'pointercancel']) $('sc').addEventListener(n, () => {
  if (guiaDrag) {
    guiaDrag = null;
    saveScene();
  }
});
/* al volver de elegir un archivo, reajusta la pantalla horizontal */
addEventListener('focus', () => setTimeout(layout, 300));
document.addEventListener('visibilitychange', () => setTimeout(layout, 300));
