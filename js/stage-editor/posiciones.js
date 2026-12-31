function posEditor(uid, name) {
  if (mode === 'h') return toPortrait().then(() => posEditor(uid, name));
  stop();
  modal('Posición de personaje', box => {
    box.classList.add('full');
    el(box, 'b', '1. Personaje');
    const g3 = el(box, 'div', null, 'grid');
    for (const q of scene.list.filter(isChar)) btn(g3, q.kind === 'extra' ? q.name : LABEL[q.kind], () => posEditor(q.uid), q.uid === uid ? 'main' : '');
    const e = byId(uid) || ent('bf'), kind = e.uid, m = media.get(e.uid);
    if (!m?.anims.length) {
      el(box, 'div', 'Primero importa este personaje con su XML y su imagen.');
      btn(box, 'Importar personaje', () => importChar(kind, () => posEditor(kind)), 'main');
      btn(box, 'Volver', posDone);
      return
    }
    const
      rank = a => (AORD.indexOf(a.name) + 1) || 99,
      list = [...m.anims].sort((a, b) => rank(a) - rank(b)),
      a = list.find(q => q.name === name) || list[0],
      idle = list[0];
    el(box, 'b', '2. Vista previa (la sombra es idle)');
    const cn = el(box, 'canvas'), x = cn.getContext('2d');
    cn.width = cn.height = 600;
    const [bw, bh] = size(e), big = Math.max(bw, bh) * 1.5, k = 600 / big * Math.min(2, e.s), info = el(box, 'div');
    const
      draw1 = (an, f, alpha) => {
        x.save();
        x.globalAlpha = alpha;
        x.translate(300, 520);
        x.scale(k, k);
        x.translate(-bw / 2 - an.offsets[0], -bh - an.offsets[1]);
        if (e.flip) {
          x.translate(f.fw, 0);
          x.scale(-1, 1)        
}
        x.translate(-f.fx, -f.fy);
        if (f.rot) {
          x.translate(0, f.w);
          x.rotate(-Math.PI / 2)        
}
        x.drawImage(an.img || m.img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
        x.restore()
      };
    const
      paint = () => {
        x.fillStyle = '#f4f1ff';
        x.fillRect(0, 0, 600, 600);
        for (let i = 0; i <= 600; i += 30) {
          x.fillStyle = i === 300 ? '#e0508a' : '#c3bde0';
          x.fillRect(i, 0, 1, 600);
          x.fillStyle = i === 510 ? '#e0508a' : '#c3bde0';
          x.fillRect(0, i + 10, 600, 1)
        }
        if (a !== idle) draw1(idle, idle.frames[0], .3);
        draw1(a, a.frames[Math.floor(performance.now() * a.fps / 1000) % a.frames.length], 1);
        info.textContent = `${a.name}: ${a.offsets[0]}, ${a.offsets[1]} · tamaño x${e.s.toFixed(2)}`
      };
    const tick = () => {
      if (!cn.isConnected) return;
      paint();
      requestAnimationFrame(tick)    
};
    requestAnimationFrame(tick);
    const keep = () => {
      scene.custom = true;
      saveScene();
      dirty = true    
};
    const
      move = (dx, dy) => () => {
        a.offsets = [a.offsets[0] - dx * pStep, a.offsets[1] - dy * pStep];
        e.off = { ...e.off, [a.name]: a.offsets };
        keep()      
};
    el(box, 'b', '3. Mover esta animación');
    const g4 = el(box, 'div', null, 'grid');
    g4.style.gridTemplateColumns = '1fr 1fr 1fr';
    btn(g4, '➖ Achicar', () => {
      e.s = Math.max(.05, e.s / 1.05);
      keep();
      posEditor(kind, a.name)    
});
    btn(g4, '⬆', move(0, -1));
    btn(g4, '➕ Agrandar', () => {
      e.s *= 1.05;
      keep();
      posEditor(kind, a.name)    
});
    btn(g4, '⬅', move(-1, 0));
    btn(g4, '⬇', move(0, 1));
    btn(g4, '➡', move(1, 0));
    if (e.kind === 'bf') btn(box, '💀 Editar animación de muerte', () => deathMenu(kind));
    /* El traductor de idiomas guarda dataset.es y reescribe el texto: hay que actualizar ambos */
    const sb = btn(box, `Cada toque mueve ${pStep} px`, () => {
      pStep = pStep === 5 ? 1 : pStep === 1 ? 20 : 5;
      const t = `Cada toque mueve ${pStep} px`;
      sb.textContent = t;
      sb.dataset.es = t;
    });
    sb.dataset.es = `Cada toque mueve ${pStep} px`;
    el(box, 'b', '4. Elegir animación');
    const g5 = el(box, 'div', null, 'grid');
    for (const q of list) btn(g5, ANAME[q.name] || q.name, () => posEditor(kind, q.name), q === a ? 'on' : '');
    btn(box, '🎥 Cámara de este personaje', () => camMenu(kind));
    btn(box, '✔ Listo', posDone, 'main')
  })
}

