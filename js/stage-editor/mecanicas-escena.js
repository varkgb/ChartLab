/* ---------- colocar mecánicas sobre la escena, con la forma del teléfono ---------- */
function lienzoEscena(box, boton, marcar) {
  const
    cn = el(box, 'canvas'),
    c = cn.getContext('2d'),
    W = Math.round(720 * Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height)),
    ox = (W - 1280) / 2;
  cn.width = W;
  cn.height = 720;
  cn.style.cssText = 'width:100%;min-height:0;flex:none;touch-action:none;border:2px solid #fff';
  const
    tick = () => {
      if (!cn.isConnected) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#000';
      c.fillRect(0, 0, W, 720);
      c.translate(ox, 0);
      for (const q of [...scene.list].sort((a, b) => a.z - b.z)) drawEnt(c, q);
      marcar(c);
      requestAnimationFrame(tick)
    };
  requestAnimationFrame(tick);
  const
    mover = ev => {
      if (!ev.buttons) return;
      const k = W / cn.clientWidth, h = boton();
      h.x = ev.offsetX * k - ox - h.w / 2;
      h.y = ev.offsetY * k - h.h / 2
    };
  cn.onpointerdown = ev => {
    cn.setPointerCapture(ev.pointerId);
    mover(ev)  
};
  cn.onpointermove = mover;
  cn.onpointerup = () => saveScene()
}
const listaBase = eventList;
eventList = function() {
  listaBase();
  const box = modalEl?.querySelector('.box');
  if (!box) return;
  btn(box, '⚔ Botones de atacar y esquivar', () => mecMenu());
  btn(box, '🎬 Cinemáticas', cineMenu)
};

