/* ---------- zoom del editor con dos dedos ---------- */
const vz = { z: 1, x: 0, y: 0 }, dedos = new Map();
let pellizco = null;
const puntoBase = point;
point = function(e) {
  const [x, y] = puntoBase(e);
  return editing ? [(x - 640 - vz.x) / vz.z + 640, (y - 360 - vz.y) / vz.z + 360] : [x, y]
};
st.addEventListener('pointerdown', e => {
  if (!editing || e.target !== sc) return;
  dedos.set(e.pointerId, puntoBase(e));
  if (dedos.size >= 2) {
    if (drag) {
      drag.q.x = drag.x0;
      drag.q.y = drag.y0    
}
    drag = guiaDrag = null;
    sel = guiaSel = null;
    bar();
    dirty = true;
    e.stopImmediatePropagation();
    pellizco = medir()
  }
}, true);
function medir() {
  const [a, b] = [...dedos.values()];
  return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }
}
st.addEventListener('pointermove', e => {
  if (!dedos.has(e.pointerId)) return;
  dedos.set(e.pointerId, puntoBase(e));
  if (!pellizco || dedos.size < 2) return;
  e.stopImmediatePropagation();
  const m = medir(), z = Math.min(3, Math.max(.3, vz.z * m.d / pellizco.d)), f = z / vz.z;
  vz.x = m.x - 640 - (pellizco.x - 640 - vz.x) * f;
  vz.y = m.y - 360 - (pellizco.y - 360 - vz.y) * f;
  vz.z = z;
  pellizco = m;
  dirty = true
}, true);
for (const n of ['pointerup', 'pointercancel']) st.addEventListener(n, e => {
  dedos.delete(e.pointerId);
  if (dedos.size < 2) pellizco = null
}, true);

