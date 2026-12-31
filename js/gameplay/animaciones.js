async function applyMoves(e, m, hojas = new Map()) {
  for (const [mv] of MOVES) {
    const v = e.moves?.[mv];
    if (!v) continue;
    let img = m.img, frames;
    if (v.png) {
      img = hojas.get(v.png);
      if (!img) hojas.set(v.png, img = await createImageBitmap(v.png));
      frames = v.xml ? parseAtlas(v.xml) : [whole(img, e.id + ' ' + mv + '0000')]    
} else frames = e.xml ? parseAtlas(e.xml) : [];
    let f = v.prefix ? frames.filter(q => baseName(q) === v.prefix) : [], prefix = v.prefix;
    if (!f.length) {
      const found = animations({}, frames), a = found.find(q => q.name === mv) || (v.png ? found[0] : null);
      if (a) {
        f = a.frames;
        prefix = a.prefix      
} else if (v.png && frames.length) {
        f = frames;
        prefix = baseName(frames[0])      
} else continue
    }
    const
      old = m.anims.find(q => q.name === mv),
      anim = {
        name: mv,
        prefix,
        offsets: !v.png && old?.prefix === prefix ? old.offsets : [0, 0],
        frames: f,
        fps: old?.fps || 24,
        img: v.png ? img : null,
        own: !!v.png      
};
    m.anims = m.anims.filter(q => q.name !== mv);
    m.anims.push(anim)
  }
  if (e.moves && Object.keys(e.moves).length && !m.anims.some(a => a.name === 'idle' || a.name === 'danceLeft')) m.anims.unshift({ name: 'idle', prefix: e.id + ' base', offsets: [0, 0], frames: [whole(m.img, e.id + ' base0000')], fps: 24 })
}

function slide(id, to) {
  let d = touches[id];
  if (d === undefined || d === to) return;
  const step = to > d ? 1 : -1;
  while (d !== to) {
    held[d]--;
    d += step;
    touches[id] = d;
    if (playing) hit(d); else held[d] = (held[d] || 0) + 1  
}
  dirty = true
}

function die() {
  stop();
  closeModal();
  held = {};
  for (const k in touches) delete touches[k];
  dead = { at: performance.now(), confirm: null };
  $('pb').style.display = 'none';
  dirty = true;
  const b = $('bar');
  b.textContent = '';
  b.style.display = 'flex';
  btn(b, '🔁 Reintentar', () => {
    if (!dead || dead.confirm) return;
    dead.confirm = performance.now();
    dirty = true;
    /* pantalla negra breve + reinicio fluido como el juego base */
    retry = setTimeout(() => {
      const stage = $('stage');
      if (stage) {
        stage.style.transition = 'opacity .25s';
        stage.style.opacity = '0';
      }
      setTimeout(() => {
        reset();
        if (stage) {
          stage.style.opacity = '1';
          stage.style.transition = '';
        }
        start();
      }, 280);
    }, 700);
  }, 'main');
  btn(b, '✖ Salir', leave);
  if (scene.retryRect) b.firstChild.style.display = 'none';
}

function addExtras(e, m, frames) {
  const has = n => m.anims.some(a => a.name === n || a.prefix === n);
  for (const j of e.json?.animations || []) {
    if (j.assetPath || has(j.name)) continue;
    const f = frames.filter(f => f.name.startsWith(j.prefix));
    if (f.length) m.anims.push({ name: j.name, prefix: j.prefix, offsets: j.offsets || [0, 0], frames: f, fps: j.frameRate || 24, json: j })
  }
  for (const n of new Set(frames.map(baseName))) {
    if (m.anims.some(a => a.frames.some(f => baseName(f) === n))) continue;
    m.anims.push({ name: n.trim(), prefix: n, offsets: [0, 0], frames: frames.filter(f => baseName(f) === n), fps: 24 })
  }
}

async function toPortrait() {
  posFromH = true;
  closeModal();
  stop();
  clearTimeout(retry);
  dead = null;
  testing = false;
  editing = false;
  mode = 'edit';
  $('stage').style.display = 'none';
  $('bar').style.display = 'none';
  $('test').textContent = '🎮 Probar';
  try {
    await document.documentElement.requestFullscreen();
    await screen.orientation.lock('portrait')  
} catch (e) {
    try {
      screen.orientation.unlock();
      if (document.fullscreenElement) await document.exitFullscreen()    
} catch (x) { }
  }
}

async function posDone() {
  if (!posFromH) { closeModal(); return; }
  posFromH = false;
  /* Loader INMEDIATO al tocar Listo (antes del negro / carga de assets) */
  let load = document.getElementById('pos-load');
  if (!load) {
    load = document.createElement('div');
    load.id = 'pos-load';
    load.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#120c20;display:grid;place-content:center;text-align:center;font:18px system-ui;color:#fff;padding:24px';
    load.innerHTML = '<div style="font-size:28px;margin-bottom:8px">⏳</div><b>Cargando escenario…</b><small style="opacity:.8;margin-top:8px">Un momento</small>';
    document.body.append(load);
  }
  closeModal();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  try {
    await openStage();
    pauseMenu();
  } finally {
    load.remove();
  }
}

