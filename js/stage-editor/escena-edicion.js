function size(e) {
  const m = media.get(e.uid);
  if (!m) return e.kind === 'bg' || e.kind === 'prop' ? [200, 200] : [200, 400];
  const f = m.anims.find(a => a.name === 'idle')?.frames[0] || m.anims[0]?.frames[0];
  return f ? [f.fw, f.fh] : [m.img.width, m.img.height]
}

function rect(e) {
  const [w, h] = size(e), W2 = w * e.s * (e.sx || 1), H2 = h * e.s * (e.sy || 1);
  return isChar(e) ? [e.x - W2 / 2, e.y - H2 - OY, W2, H2] : [e.x, e.y - OY, W2, H2]
}

function layout() {
  if (mode !== 'h') return;
  /* con el teclado abierto no se recalcula: encogía y giraba las ventanas */
  const f = document.activeElement;
  if (SW && f?.tagName === 'INPUT' && !['range', 'button', 'file'].includes(f.type)) return;
  const stEl = typeof st !== 'undefined' ? st : document.getElementById('stage');
  if (!stEl) return;
  const vw = Math.max(1, innerWidth), vh = Math.max(1, innerHeight);
  /* Si el teléfono está en vertical, simulamos horizontal con CSS; evita quedar a media pantalla */
  rot = vh > vw;
  SW = rot ? vh : vw;
  SH = rot ? vw : vh;
  stEl.style.width = SW + 'px';
  stEl.style.height = SH + 'px';
  stEl.style.transformOrigin = '0 0';
  stEl.style.transform = rot ? `translateX(${vw}px) rotate(90deg)` : '';
  stEl.style.left = '0';
  stEl.style.top = '0';
  const scEl = typeof sc !== 'undefined' ? sc : document.getElementById('sc');
  /* Menos píxeles en edición / poco RAM / zoom alejado: evita lag y cierres al arrastrar lejos */
  const mem = navigator.deviceMemory || 8;
  let r = Math.min(devicePixelRatio || 1, mem <= 4 ? 1 : mem <= 6 ? 1.15 : 1.35);
  if (editing) r = Math.min(r, 1.1);
  if (typeof vz !== 'undefined' && vz.z < 0.7) r = Math.min(r, 1);
  if (scEl) {
    const nw = Math.round(SW * r), nh = Math.round(SH * r);
    /* no redimensionar el canvas en cada layout si no cambió (evita parpadeos y GC) */
    if (scEl.width !== nw || scEl.height !== nh) {
      scEl.width = nw;
      scEl.height = nh;
    }
  }
  const libre = SW - (editing ? 176 : 0);
  K = Math.min(libre / 1280, SH / 720) || 1;
  OX = (libre / K - 1280) / 2;
  OT = (SH / K - 720) / 2;
  dirty = true;
}
/* Reaplica layout al girar el teléfono (evita pantalla a la mitad) */
addEventListener('orientationchange', () => {
  setTimeout(layout, 50);
  setTimeout(layout, 250);
  setTimeout(layout, 500);
});
addEventListener('resize', () => { if (mode === 'h') layout(); });

function point(e) {
  const x = rot ? e.clientY : e.clientX, y = rot ? innerWidth - e.clientX : e.clientY;
  return [x / K - OX, y / K - OT]
}

function edit() {
  stop();
  editing = true;
  sel = null;
  $('pb').style.display = 'none';
  bar();
  dirty = true
}

function endEdit() {
  editing = false;
  sel = null;
  $('pb').style.display = '';
  bar();
  saveScene();
  pauseMenu()
}

function bar() {
  const b = $('bar');
  b.textContent = '';
  b.style.display = editing ? 'grid' : 'none';
  st.classList.toggle('ed', editing);
  layout();
  if (!editing) return;
  const grupo = () => el(b, 'div', null, 'g');
  window.Hist?.escena.anota();
  const titulo = t => el(b, 'small', t);
  titulo('Cambios');
  const hg = grupo();
  btn(hg, '↩ Deshacer', () => Hist.escena.mover(false));
  btn(hg, '↪ Rehacer', () => Hist.escena.mover(true));
  btn(hg, '✔\nListo', endEdit, 'main');
  const
    e = scene.list.find(q => q.uid === sel),
    change = fn => () => {
      fn();
      scene.custom = true;
      saveScene();
      bar();
      dirty = true    
};
  if (e) {
    el(b, 'span', `${LABEL[e.kind]}: ${e.name} (${Math.round(e.x)}, ${Math.round(e.y)}) x${e.s.toFixed(2)}`);
    titulo('Lo elegido');
    const o = grupo();
    const
      zoom = f => change(() => {
        const [w, h] = size(e), o = e.s;
        e.s = Math.max(.05, e.s * f);
        if (!isChar(e)) {
          e.x -= w * (e.s - o) / 2;
          e.y -= h * (e.s - o) / 2        
}      
});
    btn(o, '➖\nChico', zoom(1 / 1.1));
    btn(o, '➕\nGrande', zoom(1.1));
    if (!isChar(e)) {
      const estirar = (k, f) => change(() => {
        const [, , w0, h0] = rect(e);
        e[k] = Math.max(.05, (e[k] || 1) * f);
        const [, , w1, h1] = rect(e);
        e.x -= (w1 - w0) / 2;
        e.y -= (h1 - h0) / 2;
      });
      btn(o, '↔➕\nEstirar X', estirar('sx', 1.05));
      btn(o, '↔➖\nEncoger X', estirar('sx', 1 / 1.05));
      btn(o, '↕➕\nEstirar Y', estirar('sy', 1.05));
      btn(o, '↕➖\nEncoger Y', estirar('sy', 1 / 1.05));
      const es = q => q.e === 'ChFollow' && q.v.name === e.id, fijo = events.some(es);
      btn(o, fijo ? '📌\nFijado ✅' : '📌\nFijar a pantalla', change(() => {
        for (let i = events.length; i--;) if (es(events[i])) events.splice(i, 1);
        if (!fijo) events.unshift({ t: 0, e: 'ChFollow', v: { name: e.id, eje: 'xy' } });
        save();
      }));
    }
    btn(o, '↔\nVoltear', change(() => e.flip = !e.flip));
    btn(o, '⬆\nAl frente', change(() => e.z += 50));
    btn(o, '⬇\nAl fondo', change(() => e.z -= 50));
    btn(o, '🗑\nBorrar', change(() => {
      scene.list = scene.list.filter(q => q !== e);
      media.delete(e.uid);
      if (isChar(e) && e.kind !== 'extra') scene.list.push(blank(e.kind));
      sel = null
    }))
  }
  titulo('Escena y vista');
  const g = grupo();
  btn(g, '🗂\nCapas', capas);
  btn(g, '📦\nObjetos', () => typeof listaObjetos === 'function' && listaObjetos());
  btn(g, '🎯\nElegir capa', () => typeof seleccionarCapa === 'function' && seleccionarCapa());
  btn(g, '⚙\nRitmo', rhythm);
  btn(g, '🔍\n100%', () => { Object.assign(vz, { z: 1, x: 0, y: 0 }); dirty = true; });
  btn(g, guiaVer ? '👁\nGuías sí' : '🚫\nGuías no', () => { guiaVer = !guiaVer; guiaSel = null; bar(); dirty = true });
}

