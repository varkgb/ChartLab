/* T11: hacia dónde mira la cámara con cada personaje (cameraOffsets de V-Slice) */
const CAM_DEF = { bf: [-100, -100], dad: [150, -100], gf: [0, 0] };
function camMenu(uid) {
  if (mode === 'h') return toPortrait().then(() => camMenu(uid));
  stop();
  modal('Cámara del personaje', box => {
    box.classList.add('full');
    const g = el(box, 'div', null, 'grid');
    for (const q of scene.list.filter(isChar)) btn(g, q.kind === 'extra' ? q.name : LABEL[q.kind], () => camMenu(q.uid), q.uid === uid ? 'main' : '');
    const e = byId(uid) || ent('bf'), cn = el(box, 'canvas'), c = cn.getContext('2d'), info = el(box, 'div');
    cn.width = 960;
    cn.height = 540;
    cn.style.cssText = 'width:100%;height:auto;min-height:0;flex:none';
    const off = () => e.camOff || CAM_DEF[e.kind] || [0, 0];
    const pintar = () => {
      const [x, y, w, h] = rect(e), [dx, dy] = off(), cx = x + w / 2 + dx, cy = y + h / 2 + dy;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#222';
      c.fillRect(0, 0, 960, 540);
      c.setTransform(.375, 0, 0, .375, 240, 135); /* escena a la mitad del lienzo, con margen */
      for (const q of [...scene.list].sort((a, b) => a.z - b.z)) drawEnt(c, q);
      c.strokeStyle = '#ffd23f';
      c.lineWidth = 8;
      c.strokeRect(cx - 640, cy - 360, 1280, 720);
      c.fillStyle = '#ffd23f';
      c.fillRect(cx - 10, cy - 10, 20, 20);
      info.textContent = `Cámara: ${dx}, ${dy}. Vista aproximada.`
    };
    const guardar = v => {
      v ? e.camOff = v : delete e.camOff;
      scene.custom = true;
      saveScene();
      pintar()
    };
    if (e.kind === 'extra') el(box, 'div', 'Los extras usan la cámara normal del juego.');
    const f = el(box, 'div', null, 'grid');
    f.style.gridTemplateColumns = '1fr 1fr 1fr';
    for (const [t, x, y] of [['', 0, 0], ['⬆', 0, -25], ['', 0, 0], ['⬅', -25, 0], ['⬇', 0, 25], ['➡', 25, 0]])
      t ? btn(f, t, () => guardar([off()[0] + x, off()[1] + y])) : el(f, 'span');
    btn(box, '↩ Cámara original', () => guardar(null));
    btn(box, '🧍 Posición y animaciones', () => posEditor(e.uid));
    btn(box, '✔ Listo', posDone, 'main');
    pintar()
  })
}
