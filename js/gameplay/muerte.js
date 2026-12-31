/* Pantalla de muerte: posición del personaje, fondo y hitbox de Retry (coordenadas de pantalla 1280×720) */
let fondoM = { file: null };
function soltarFondo(o = fondoM) {
  const v = o.img;
  if (v instanceof HTMLVideoElement) { v.pause(); v.removeAttribute('src'); v.load(); }
  else v?.close?.();
  o.cuadros?.forEach(q => q.width = 0);
  if (o.url) URL.revokeObjectURL(o.url);
  if (o === fondoM) fondoM = { file: null };
}
async function cargarFondo() {
  const f = scene.muerte?.file;
  if (!f || f === fondoM.file) return;
  soltarFondo();
  const o = fondoM = { file: f };
  try {
    if (f.type.startsWith('video')) {
      const v = document.createElement('video');
      v.muted = v.loop = v.playsInline = true;
      v.src = o.url = URL.createObjectURL(f);
      v.play().catch(() => { });
      o.img = v
    }
    else if (f.type === 'image/gif') Object.assign(o, await gifCuadros(f));
    else o.img = await createImageBitmap(f)
  } catch (x) {
    say('No pude leer ese fondo.')
  }
  if (o !== fondoM) soltarFondo(o); // se cambió de pantalla mientras cargaba
}
function pintaFondo(c) {
  const m = scene.muerte;
  if (!m?.fondo) return;
  if (!m.file) {
    for (const q of [...scene.list].sort((a, b) => a.z - b.z)) if (q.kind !== 'bf') drawEnt(c, q);
    return  
}
  cargarFondo();
  const
    i = fondoM.cuadros ? fondoM.cuadros[Math.floor(performance.now() * fondoM.fps / 1000) % fondoM.cuadros.length] : fondoM.img,
    w = i?.videoWidth || i?.width,
    h = i?.videoHeight || i?.height;
  if (!w) return;
  const k = Math.max(1280 / w, 720 / h);
  c.drawImage(i, 640 - w * k / 2, 360 - h * k / 2, w * k, h * k)
}
function posMuerte(e) {
  const [x, y, w, h] = rect(e), m = scene.muerte || {};
  return { cx: x + w / 2, cy: y + h / 2, x: m.x ?? 640, y: m.y ?? 330, z: m.z ?? Math.min(1.5, 520 / h) }
}
function fadeMsMuerte() {
  const s = scene.muerte?.fadeSec;
  if (s != null && s >= 0) return Math.max(50, s * 1000);
  return 900;
}
function drawDeath() {
  const c = h2, r = sc.width / SW, e = ent('bf');
  c.setTransform(r, 0, 0, r, 0, 0);
  c.fillStyle = '#000';
  c.fillRect(0, 0, SW, SH);
  c.scale(K, K);
  c.translate(OX, OT);
  pintaFondo(c);
  const a = posMuerte(e), q = Math.min(1, (performance.now() - dead.at) / fadeMsMuerte()), p = q * q * (3 - 2 * q), z = 1 + (a.z - 1) * p;
  c.translate(a.cx + (a.x - a.cx) * p, a.cy + (a.y - a.cy) * p);
  c.scale(z, z);
  c.translate(-a.cx, -a.cy);
  drawEnt(c, e)
}
function hitboxMenu(uid) {
  full('Pantalla de muerte', box => {
    const e = byId(uid), m = scene.muerte || (scene.muerte = {}), h = scene.retryRect || { x: 540, y: 560, w: 200, h: 120 };
    scene.retryRect = h;
    let modo = 'p';
    el(box, 'div', 'El recuadro es la pantalla. Elige qué mover y arrástralo.');
    el(box, 'div', 'Segundos hasta oscurecer / centrar cámara (0.1 = casi instantáneo)');
    const fadeI = el(box, 'input');
    fadeI.type = 'number'; fadeI.min = '0.05'; fadeI.max = '5'; fadeI.step = '0.05';
    fadeI.value = m.fadeSec != null ? m.fadeSec : 0.9;
    fadeI.style.width = '100%';
    fadeI.onchange = () => {
      const v = +fadeI.value;
      if (v >= 0.05 && v <= 5) { m.fadeSec = v; scene.custom = true; saveScene(); }
      else fadeI.value = m.fadeSec != null ? m.fadeSec : 0.9;
    };
    const cn = el(box, 'canvas'), c = cn.getContext('2d');
    cn.className = 'sem';
    cn.width = 1280;
    cn.height = 720;
    const
      pintar = () => {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = '#000';
        c.fillRect(0, 0, 1280, 720);
        pintaFondo(c);
        const a = posMuerte(e), d0 = dead;
        dead = { at: -1e9 };
        c.save();
        c.translate(a.x, a.y);
        c.scale(a.z, a.z);
        c.translate(-a.cx, -a.cy);
        drawEnt(c, e);
        c.restore();
        dead = d0;
        if (scene.retryRect) {
          c.fillStyle = '#f003';
          c.strokeStyle = 'red';
          c.lineWidth = 6;
          c.fillRect(h.x, h.y, h.w, h.h);
          c.strokeRect(h.x, h.y, h.w, h.h)
        }
      };
    const guardar = () => {
      scene.custom = true;
      saveScene();
      pintar()    
};
    const
      mover = ev => {
        if (!ev.buttons) return;
        const
          k = 1280 / cn.clientWidth,
          x = Math.max(0, Math.min(1280, ev.offsetX * k)),
          y = Math.max(0, Math.min(720, ev.offsetY * k));
        if (modo === 'p') {
          m.x = x;
          m.y = y        
} else {
          h.x = x - h.w / 2;
          h.y = y - h.h / 2        
}
        pintar()
      };
    cn.onpointerdown = ev => {
      cn.setPointerCapture(ev.pointerId);
      mover(ev)    
};
    cn.onpointermove = mover;
    cn.onpointerup = guardar;
    const g = el(box, 'div', null, 'grid');
    const
      bp = btn(g, '🧍 Mover personaje', () => elegir('p'), 'on'),
      br = btn(g, '🟥 Mover Retry', () => {
        scene.retryRect = h;
        elegir('r');
        guardar()      
});
    const elegir = v => {
      modo = v;
      bp.classList.toggle('on', v === 'p');
      br.classList.toggle('on', v === 'r')    
};
    const zoom = f => () => {
      m.z = Math.max(.2, Math.min(4, posMuerte(e).z * f));
      guardar()    
};
    btn(g, '➕ Acercar', zoom(1.15));
    btn(g, '➖ Alejar', zoom(1 / 1.15));
    const
      talla = (dw, dh) => () => {
        const w = Math.max(60, h.w + dw), t = Math.max(60, h.h + dh);
        h.x -= (w - h.w) / 2;
        h.y -= (t - h.h) / 2;
        h.w = w;
        h.h = t;
        guardar()
      };
    btn(g, '↔ Más ancho', talla(60, 0));
    btn(g, '↔ Menos ancho', talla(-60, 0));
    btn(g, '↕ Más alto', talla(0, 40));
    btn(g, '↕ Menos alto', talla(0, -40));
    const texto = () => m.fondo ? '🖼 Fondo: personalizado' : '⬛ Fondo: pantalla negra';
    const sw = btn(box, texto(), () => {
      m.fondo = !m.fondo;
      sw.textContent = texto();
      guardar()    
}, 'main');
    fileIn(box, 'Tu fondo (imagen, GIF o video)', async f => {
      m.file = f;
      m.fondo = true;
      sw.textContent = texto();
      await cargarFondo();
      guardar()    
});
    btn(box, 'Centrar personaje', () => {
      delete m.x;
      delete m.y;
      delete m.z;
      guardar()    
});
    btn(box, 'Sin hitbox (usar botón Reintentar)', () => {
      delete scene.retryRect;
      guardar()    
});
    btn(box, '✔ Listo', () => {
      saveScene();
      deathMenu(uid)    
}, 'main');
    const t = setInterval(() => cn.isConnected ? pintar() : clearInterval(t), 80);
    pintar()
  })
}
$('sc').addEventListener('pointerdown', ev => {
  const h = scene.retryRect;
  if (!dead || dead.confirm || !h) return;
  const p = SW / ev.currentTarget.clientWidth, x = ev.offsetX * p / K - OX, y = ev.offsetY * p / K - OT;
  if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) $('bar').firstChild?.click()
});
