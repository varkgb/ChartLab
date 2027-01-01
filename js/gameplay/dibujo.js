/* un carril extra con flechas propias */
const litX = i => list().some(o => o.hoja && o.d % 4 === i && o.t <= cur && cur < o.t + Math.max(o.l || 0, 120));
const carrilX = () => scene.carriles?.[0], nCols = () => carrilX() ? 12 : 8;
let _sortedList = null, _sortedAt = 0;
function sceneSorted() {
  const now = performance.now();
  if (!_sortedList || now - _sortedAt > 200 || dirty) {
    _sortedList = [...scene.list].sort((a, b) => a.z - b.z);
    _sortedAt = now;
  }
  return _sortedList;
}
function draw() {
  requestAnimationFrame(draw);
  if (!(playing || dirty)) return;
  if (playing) {
    cur = clock();
    if (performance.now() - lastSeek > 250) {
      $('seek').value = cur;
      lastSeek = performance.now()    
}
    if (recOn) {
      if (cur >= len) stop();
      return    
}
    if (testing) judge();
    if (cur >= len) {
      stop();
      if (mode === 'h') pauseMenu()    
}
  }
  dirty = !!dead;
  if (mode === 'h') {
    dead ? drawDeath() : drawStage();
    return  
}
  if (!W) return;
  const { w, line, px } = geo(), size = Math.round(Math.min(testing ? W * .15 : w * .9, 80));
  if (size !== G) sprites(size);
  g.fillStyle = '#120c20';
  g.fillRect(0, 0, W, H);
  const vel = velNow(), pv = px * vel / (+$('spd').value || 1);
  const Y = t => testing ? line - (t - cur) * pv : line + (t - cur) * px;
  g.font = '12px system-ui';
  if (!testing) {
    g.fillStyle = '#ffd54a';
    g.fillText('Velocidad: ' + vel.toFixed(2), 8, H - 8);
    window.drawOnda?.(line, px);
    g.fillStyle = '#fff';
    for (const [x0, b] of [[0, bpmFoe()], [W / 2, bpm()]]) {
      const s = 15000 / b;
      for (let i = Math.max(0, Math.floor((cur - line / px) / s)); Y(i * s) < H; i++) {
        g.globalAlpha = i % 16 == 0 ? .6 : i % 4 == 0 ? .3 : .1;
        g.fillRect(x0, Y(i * s), W / 2, 1)      
}
    }
    g.globalAlpha = .3;
    for (let i = 1; i < nCols(); i++)g.fillRect(i * w, 0, i % 4 ? 1 : 3, H);
    if (!testing) {
      g.save();
      g.textAlign = 'center';
      g.font = 'bold 12px sans-serif';
      for (let i = 0; i < nCols(); i++) {
        g.fillStyle = COL[i % 4];
        g.globalAlpha = .12;
        g.fillRect(i * w + 2, 0, w - 4, H);
        g.globalAlpha = 1;
        g.fillText((i < 4 ? 'RIVAL ' : i < 8 ? 'TÚ ' : 'EXT ') + '◀▼▲▶'[i % 4], (i + .5) * w, 14)
      }
      g.restore()
    }
    g.globalAlpha = .8;
    g.globalAlpha = 1
  }
  else {
    g.fillStyle = '#fff';
    g.globalAlpha = .25;
    g.fillRect(W * .4, 0, 2, H);
    g.globalAlpha = .8;
    g.fillText('Oponente (auto)', 6, 14);
    g.fillText('Tú (BF)', W * .4 + 8, 14);
    g.globalAlpha = 1
  }
  const L = list(), span = (H + w) / px;
  for (let k = first(L, cur - span - maxL); k < L.length; k++) {
    const o = L[k];
    if (o.t > cur + span) break;
    if (o.hoja && !testing && o.hoja !== carrilX()?.id) continue;
    const
      col = o.hoja ? 8 + o.d % 4 : o.d < 4 ? o.d + 4 : o.d - 4,
      ln = testing ? lane(o.d, o.hoja) : { x: (col + .5) * w, w },
      d = o.d % 4,
      x = ln.x,
      y = Y(o.t),
      end = Y(o.t + (o.l || 0)),
      z = Math.min(G, ln.w * .95);
    if (o.l) holdTail(g, d, x, y, end, z);
    if (!(testing && done.has(o))) putNote(o, d, x, y, z, g);
    if (!testing && o === last) {
      g.strokeStyle = '#ffd23f';
      g.lineWidth = 2;
      g.strokeRect(x - z / 2, y - z / 2, z, z)    
}
  }
  if (testing) for (let i = 0; i < nCols(); i++) {
    const ln = i < 8 ? lane(i) : lane(4 + i % 4, true), lit = i < 4 ? held[i] > 0 : i < 8 ? foe[i % 4] > cur : litX(i % 4);
    put(rec(i % 4, i < 4 && held[i] > 0, i < 4 ? held[i] > 0 && sing.bf?.d === i && cur < sing.bf.to : lit), ln.x, line, Math.min(G, ln.w * .95))
  }
  else {
    g.fillStyle = '#ffd23f';
    g.fillRect(0, line - 1, W, 3);
    g.textAlign = 'right';
    for (let n = Math.max(0, Math.ceil((cur - line / px) / 1000)); Y(n * 1000) < H; n++) {
      g.fillStyle = '#ffffffaa';
      if (Math.abs(Y(n * 1000) - line) > 18) g.fillText(n + ' s', W - 3, Y(n * 1000) - 2);
      g.fillRect(W - 28, Y(n * 1000), 28, 1)
    }
    g.textAlign = 'left';
    evChips(g, Y);
    g.textAlign = 'right';
    g.fillStyle = '#ffd23f';
    g.fillText((Math.max(0, cur) / 1000).toFixed(2) + ' s', W - 3, line - 5);
    g.textAlign = 'left'
  }
}

function animations(e, frames) {
  const
    out = [],
    exact = p => frames.filter(f => baseName(f) === p),
    byPrefix = p => {
      const
        all = frames.filter(f => f.name.startsWith(p)),
        clean = all.filter(f => /^\s*\d*$/.test(f.name.slice(p.length)));
      return clean.length ? clean : all
    };
  for (const a of e.json?.animations || []) {
    if (a.assetPath || !USED.includes(a.name)) continue;
    let f = byPrefix(a.prefix || '');
    if (a.frameIndices?.length) f = a.frameIndices.map(i => f[i]).filter(Boolean);
    if (f.length) out.push({ name: a.name, prefix: a.prefix, offsets: a.offsets || [0, 0], frames: f, fps: a.frameRate || 24, json: a })
  }
  const names = [...new Set(frames.map(baseName))], has = n => out.some(a => a.name === n);
  for (const name of ['idle', ...SING, ...DEATH]) {
    if (has(name) || name === 'idle' && has('danceLeft')) continue;
    const p = detect(name, names);
    if (p !== undefined) out.push({ name, prefix: p, offsets: [0, 0], frames: exact(p), fps: 24 })
  }
  if (!has('idle') && !has('danceLeft')) {
    const p = names.find(n => !EXTRA.test(words(n)));
    if (p !== undefined) out.unshift({ name: 'idle', prefix: p, offsets: [0, 0], frames: exact(p), fps: 24 })
  }
  return out
}

/* Estado runtime de animación de props (eventos PropAnim); undefined = usar e.animOn */
const propAnimRun = {};
function propAnimActiva(e) {
  if (e.uid in propAnimRun) return propAnimRun[e.uid];
  return e.animOn !== false; /* por defecto ON */
}
function drawEnt(c, e) {
  if (propHidden(e)) return;
  if (e.kind === 'extra' && !e.png && !media.get(e.mediaUid || e.uid)) return;
  const [x, y, w, h] = rect(e), m = media.get(e.mediaUid || e.uid);
  c.save();
  if ((e.s || 1) >= 2) c.imageSmoothingEnabled = false; /* sprites chicos ampliados: sin borrón */
  if (!m) {
    c.globalAlpha = .5;
    c.fillStyle = { bf: '#31b0d1', dad: '#af66ce', gf: '#a5004d' }[e.kind] || '#888';
    c.beginPath();
    c.roundRect(x + 20, y + 20, w - 40, h - 20, 40);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = '#fff';
    c.font = 'bold 30px system-ui';
    c.textAlign = 'center';
    c.fillText(e.id, x + w / 2, y + h / 2);
    c.restore();
    return
  }
  c.translate(x + w / 2, y);
  c.scale(e.s * (e.sx || 1), e.s * (e.sy || 1));
  const bw = w / e.s;
  c.translate(-bw / 2, 0);
  let a = null, t = 0;
  if (dead && e.kind === 'bf') {
    const
      get = n => m.anims.find(q => q.name === n || (q.prefix || '').toLowerCase().includes(n.toLowerCase())),
      len = q => Math.max(1, (q.frames.length * 1000) / (q.fps || 24)),
      first = get('firstDeath') || get('death') || get('die'),
      loop = get('deathLoop') || get('deathloop') || get('loop'),
      ok = get('deathConfirm') || get('confirm') || get('retry'),
      since = performance.now() - dead.at;
    if (dead.confirm && ok) {
      a = ok;
      t = performance.now() - dead.confirm;
    } else if (first && since < len(first)) {
      a = first;
      t = since;
    } else if (loop) {
      a = loop;
      t = (since - (first ? len(first) : 0)) % len(loop);
    } else if (first) {
      /* sin deathLoop: repite los últimos frames de la caída para que no se quede estático */
      a = first;
      const L = len(first);
      const hold = Math.max(L * 0.35, 400);
      t = L - hold + ((since - L) % hold);
    } else a = get('idle') || m.anims[0];
  }
  else if (m.anims.length) {
    const sg = sing[e.voz || (e.kind === 'extra' ? e.uid : e.kind)];
    const ov = testing && animNow(e, m);
    if (ov) {
      a = ov.a;
      t = ov.t    
}
    if (!a && sg && testing && cur < sg.to) {
      a = (sg.miss && animFallo(m.anims, sg.d)) || m.anims.find(q => q.name === SING[sg.d]);
      t = cur - sg.at    
}
    if (!a) {
      const
        beat = 60000 / (e.kind === 'dad' ? bpmFoe() : bpm()) * (e.danceEvery || 1),
        tt = cur - beatCfg().delay,
        L = m.anims.find(q => q.name === 'danceLeft'),
        R = m.anims.find(q => q.name === 'danceRight'),
        i = Math.floor(tt / beat);
      a = L && R ? (i & 1 ? R : L) : m.anims.find(q => q.name === 'idle') || m.anims[0];
      /* Props/fondos: respetar animOn y velocidad; personajes siguen el ritmo */
      if (!isChar(e) && !propAnimActiva(e)) t = 0;
      else t = phase(tt, beat) * (e.idleSpeed || 1);
    }
  }
  if (!a) {
    if (e.flip) {
      c.translate(m.img.width, 0);
      c.scale(-1, 1)    
}
    c.drawImage(m.img, 0, 0);
    c.restore();
    return  
}
  const
    n = Math.max(0, Math.floor(t * a.fps / 1000)),
    /* deathLoop y animaciones marcadas loop deben ciclar; el resto de personajes se quedan en el último frame */
    loopAnim = /deathLoop|deathloop|^loop$/i.test(a.name) || a.looped,
    f = a.frames[(!isChar(e) || loopAnim) ? n % a.frames.length : Math.min(n, a.frames.length - 1)];
  c.translate(-a.offsets[0], -a.offsets[1]);
  if (e.flip) {
    c.translate(f.fw, 0);
    c.scale(-1, 1)  
}
  c.translate(-f.fx, -f.fy);
  if (f.rot) {
    c.translate(0, f.w);
    c.rotate(-Math.PI / 2)  
}
  c.drawImage(a.img || m.img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  c.restore()
}

function drawStage() {
  const c = h2, r = sc.width / SW;
  c.setTransform(r, 0, 0, r, 0, 0);
  c.fillStyle = '#2b2438';
  c.fillRect(0, 0, SW, SH);
  c.scale(K, K);
  c.translate(OX, OT);
  c.textAlign = 'left';
  c.save();
  if (!editing) {
    const k_ = camNow();
    c.translate(640 + k_.x, 360 + k_.y);
    c.rotate(k_.ang * Math.PI / 180);
    c.scale(k_.z, k_.z);
    c.translate(-640, -360)
  } else {
    c.translate(640 + vz.x, 360 + vz.y);
    c.scale(vz.z, vz.z);
    c.translate(-640, -360)  
}
  for (const e of sceneSorted()) {
    const eje = !editing && seguimiento(e);
    if (!eje) { drawEnt(c, editing ? e : movido(e)); continue; }
    const k = camNow();
    c.save();
    c.setTransform(r, 0, 0, r, 0, 0);
    c.scale(K, K);
    c.translate(OX + (eje === 'y' ? k.x : 0), OT + (eje === 'x' ? k.y : 0));
    drawEnt(c, movido(e));
    c.restore();
  }
  const s_ = editing && sel && byId(sel);
  if (s_) {
    c.strokeStyle = '#ffd23f';
    c.lineWidth = 4 / (vz.z || 1);
    c.strokeRect(...cajaVista(s_));
  }
  if (editing) window.dibujarGuias?.(c);
  c.restore();
  /* Marco 1280×720 fijo en coordenadas de escenario (no sigue el zoom/pan de edición) */
  if (editing) {
    c.save();
    c.strokeStyle = '#fff9';
    c.lineWidth = 2;
    c.setLineDash([12, 8]);
    c.strokeRect(OX, OT, 1280, 720);
    c.setLineDash([]);
    c.fillStyle = '#fff';
    c.font = '22px system-ui';
    c.textAlign = 'center';
    if (OT >= 36) c.fillText('Toca y arrastra · marco fijo: 1280×720', OX + 640, OT - 12);
    c.restore();
    return;
  }
  if (G !== 125) sprites(125);
  const
    L = list(),
    /* Sin multiplicador extra: el valor de spd se exporta tal cual a scrollSpeed del chart (V-Slice) */
    v = velNow(),
    ox = -OX + 197,
    oy = 87,
    [mx, my] = desp('ChArrow', '0'),
    [ex, ey] = desp('ChArrow', '1'),
    rx = 1280 + OX - 197 - 3 * 56.5; /* arriba a la derecha, espejo del rival */
  if (carrilX()) for (let i = 0; i < 4; i++) put(rec(i, false, litX(i)), rx + i * 56.5, oy, 55, c);
  for (let i = 0; i < 4; i++) {
    put(rec(i, false, foe[i] > cur), ox + i * 56.5 + ex, oy + ey, 55, c);
    put(rec(i, held[i] > 0, held[i] > 0 && sing.bf?.d === i && cur < sing.bf.to), PX(i) + mx, PY + my, 125, c)
  }
  for (let k = first(L, cur - 500 - maxL); k < L.length; k++) {
    const o = L[k];
    if (o.t > cur + (SH / K) / v + 100) break;
    const d = o.d % 4, me = o.d < 4;
    const
      x = me ? PX(d) + mx : o.hoja ? rx + d * 56.5 : ox + d * 56.5 + ex,
      line = me ? PY + my : o.hoja ? oy : oy + ey,
      Y = t => me ? line - (t - cur) * v : line + (t - cur) * v * .45,
      z = me ? 125 : 55;
    if (o.l) {
      const a = Y(Math.max(o.t, done.has(o) ? cur : o.t)), b = Y(Math.max(o.t + o.l, done.has(o) ? cur : 0));
      holdTail(c, d, x, a, b, z)
    }
    if (!done.has(o) && (me || Y(o.t) < oy + 250)) putNote(o, d, x, Y(o.t), z, c)
  }
  drawHealth(c);
  c.fillStyle = '#fff';
  c.strokeStyle = '#000';
  c.lineWidth = 5;
  c.font = 'bold 22px system-ui';
  c.textAlign = 'center';
  const t = `Puntos: ${hits * 350}   Fallos: ${miss}`;
  c.strokeText(t, 640, 138);
  c.fillText(t, 640, 138);
  const h = `${reloj(cur)} / ${reloj(len)}`;
  c.strokeText(h, 640, 166);
  c.fillText(h, 640, 166);
  if (!editing) overlays(c)
}

function drawIcon(c, kind, x, y, losing, flip) {
  const
    img = ent(kind).icon && icons[kind],
    cf = beatCfg(),
    m = 60000 / bpm() * cf.every,
    z = playing ? 1 + cf.power * Math.max(0, 1 - phase(cur - cf.delay, m) / Math.min(m, 300)) : 1;
  c.save();
  c.translate(x, y);
  const aj = ent(kind).iconAdj || {};
  c.scale(flip !== !!aj.flip ? -z : z, z);
  if (img) {
    const two = img.width >= img.height * 1.5, w = two ? img.width / 2 : img.width, k = 110 * (aj.s || 1) / Math.max(w, img.height);
    c.drawImage(img, two && losing ? w : 0, 0, w, img.height, -w * k / 2, -img.height * k / 2, w * k, img.height * k)
  }
  else {
    c.fillStyle = kind === 'bf' ? '#31b0d1' : '#af66ce';
    c.beginPath();
    c.arc(0, 0, 34, 0, 7);
    c.fill();
    c.strokeStyle = '#000';
    c.lineWidth = 5;
    c.stroke();
    c.fillStyle = '#000';
    c.fillRect(8, -14, 7, 12);
    c.fillRect(-12, -14, 7, 12);
    c.fillRect(-14, losing ? 14 : 8, 28, 6)
  }
  c.restore()
}

function drawHealth(c) {
  const h = typeof healthShown === 'function' ? healthShown() : health;
  let ox = 0, oy = 0;
  if (typeof hurtShakeUntil === 'number' && performance.now() < hurtShakeUntil) {
    ox = (Math.random() - .5) * 14;
    oy = (Math.random() - .5) * 10;
    dirty = true;
  }
  const x = 343 + ox, w = 594, y = 82 + oy, split = x + w * (1 - h);
  c.fillStyle = '#000';
  c.fillRect(x - 4, y - 10, w + 8, 20);
  c.fillStyle = '#f00';
  c.fillRect(x, y - 6, split - x, 12);
  c.fillStyle = '#6f3';
  c.fillRect(split, y - 6, x + w - split, 12);
  drawIcon(c, 'dad', split - 48, y, h > .8, false);
  drawIcon(c, 'bf', split + 48, y, h < .2, true);
}

function drawDeath() {
  const c = h2, r = sc.width / SW, e = ent('bf');
  c.setTransform(r, 0, 0, r, 0, 0);
  c.fillStyle = '#000';
  c.fillRect(0, 0, SW, SH);
  c.scale(K, K);
  c.translate(OX, OT);
  const fade = (typeof fadeMsMuerte === 'function' ? fadeMsMuerte() : 900);
  const
    [x, y, w, h] = rect(e),
    q = Math.min(1, (performance.now() - dead.at) / fade),
    p = q * q * (3 - 2 * q),
    z = 1 + (Math.min(1.5, 520 / h) - 1) * p,
    cx = x + w / 2,
    cy = y + h / 2;
  c.translate(cx + (640 - cx) * p, cy + (330 - cy) * p);
  c.scale(z, z);
  c.translate(-cx, -cy);
  drawEnt(c, e)
}

function animNow(e, m) {
  let r = null;
  for (const q of past()) if (q.e === 'PlayAnimation' && (q.v.target === e.kind || q.v.target === e.uid || q.v.target === e.id)) {
    const a = m.anims.find(a => a.name === q.v.anim);
    if (a) r = cur - q.t < Math.max(400, a.frames.length * 1000 / a.fps) ? { a, t: cur - q.t } : null
  }
  return r
}

/* Sin skin: instakill ✖, daño ⊘, curar ✨, obligatoria ❗, canto GF/extra ♪, custom ✦ */
function simboloNota(k) {
  if (!k || k === 'normal' || k === 'alt') return null;
  if (typeof esKindCanto === 'function' ? esKindCanto(k) : /^(gfsing|gf-sing|canta-|tercera:)/i.test(String(k)))
    return { t: '♪', c: '#f8a' }; /* canta GF/extra — NO daño */
  if (k === 'instakill' || /^(kill|death|mine)$/i.test(k) || /insta[-_]?kill|death[-_]?note/i.test(k)) return { t: '✖', c: '#f22' };
  if (k === 'hurt' || /^(hurt|damage)$/i.test(k) || /veneno|poison/i.test(k)) return { t: '⊘', c: '#e33' };
  if (k === 'heal') return { t: '✨', c: '#6f6' };
  if (k === 'musthit') return { t: '❗', c: '#fc0' };
  const cfg = mod.specialCfg?.[k];
  if (cfg?.efecto === 'kill') return { t: '✖', c: '#f22' };
  if (cfg?.efecto === 'dano') return { t: '⊘', c: '#e33' };
  if (cfg?.efecto === 'heal') return { t: '✨', c: '#6f6' };
  if (cfg?.efecto === 'musthit') return { t: '❗', c: '#fc0' };
  return { t: '✦', c: '#8af' };
}

function putNote(o, d, x, y, z, c) {
  const T = noteTex[o.k];
  const sc = (mod.specialCfg?.[o.k]?.scale) || 1;
  if (T?.img && T.d?.[d]) {
    const f = T.d[d], k = (z * sc) / Math.max(f.w, f.h, 1);
    c.drawImage(T.img, f.x, f.y, f.w, f.h, x - f.w * k / 2, y - f.h * k / 2, f.w * k, f.h * k);
    return;
  }
  put(d, x, y, z, c);
  const sym = simboloNota(o.k);
  if (sym) {
    c.save();
    c.fillStyle = sym.c;
    c.font = `bold ${z * .55}px system-ui`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(sym.t, x, y);
    c.restore();
  }
}

async function hudAssets(add, assets) {
  const wid = slug(mod.folder) || 'semana';
  for (const k in mod.hud || {}) {
    const [, key, scale] = HUD[k], path = `hud/${wid}/${k}`;
    add(`shared/images/${path}.png`, await pngBytes(mod.hud[k]));
    assets[key] = { assetPath: 'shared:' + path, scale }
  }
  return assets
}

function vista(box, blob, texto) {
  el(box, 'div', texto);
  if (blob) miniatura(box, blob);
}
/* vista previa en la barra de vida: tamaño y hacia dónde mira */
async function vistaBarra(box, e, kind) {
  const cn = el(box, 'canvas'), c = cn.getContext('2d'), aj = e.iconAdj || { s: 1, flip: false };
  cn.width = 320;
  cn.height = 130;
  cn.style.cssText = 'width:100%;height:auto;min-height:0;aspect-ratio:32/13;flex:none';
  el(box, 'div', 'Tamaño en la barra de vida');
  const r = el(box, 'input');
  Object.assign(r, { type: 'range', min: .5, max: 2, step: .05 });
  r.value = aj.s;
  const im = await createImageBitmap(e.icon), w = im.width >= im.height * 1.5 ? im.width / 2 : im.width;
  const pintar = () => {
    const k = 60 * aj.s / Math.max(w, im.height);
    c.clearRect(0, 0, 320, 130);
    c.fillStyle = '#f00';
    c.fillRect(20, 60, 140, 10);
    c.fillStyle = '#6f3';
    c.fillRect(160, 60, 140, 10);
    c.save();
    c.translate(kind === 'bf' ? 186 : 134, 65);
    c.scale((kind === 'bf') !== aj.flip ? -1 : 1, 1);
    c.drawImage(im, 0, 0, w, im.height, -w * k / 2, -im.height * k / 2, w * k, im.height * k);
    c.restore()
  };
  const guardar = () => {
    e.iconAdj = aj;
    pintar();
    dirty = true
  };
  r.oninput = () => {
    aj.s = +r.value;
    guardar()
  };
  r.onchange = () => saveScene();
  btn(box, '↔ Cambiar hacia dónde mira', () => {
    aj.flip = !aj.flip;
    guardar();
    saveScene()
  });
  pintar()
}
/* vista de Freeplay: solo si el usuario importó uno (nunca el de la barra de vida) */
async function vistaFree(box, e) {
  if (!e.freeAnim && !e.free) {
    el(box, 'div', 'Freeplay: sin icono propio (impórtalo abajo)');
    return;
  }
  el(box, 'div', e.freeAnim ? 'Freeplay: animado' : 'Freeplay: imagen');
  const cn = el(box, 'canvas'), c = cn.getContext('2d'), a = { s: 1, x: 0, y: 0, ...e.freeAdj };
  let im = await createImageBitmap(e.freeAnim ? e.freeAnim.png : e.free);
  if (!e.freeAnim) {
    const S = 32 * a.s, m = (Math.max(32, S) - S) / 2, w = im.width, t = S / Math.max(w, im.height);
    cn.width = 2 * (Math.max(32, S) + Math.max(0, a.x));
    cn.height = 2 * (Math.max(32, S) + Math.max(0, a.y));
    cn.style.cssText = `width:${cn.width}px;max-width:100%;height:auto;min-height:0;flex:none;align-self:flex-start;background:#8884`;
    c.imageSmoothingEnabled = false;
    c.drawImage(im, 0, 0, w, im.height, 2 * (a.x + m) + (S - w * t), 2 * (a.y + m) + (S - im.height * t), 2 * w * t, 2 * im.height * t);
    return im.close();
  }
  const f = e.freeAnim && parseAtlas(e.freeAnim.xml)[0];
  const [x, y, w, h] = f ? [f.x, f.y, f.w, f.h] : [0, 0, im.width, im.height], z = f ? 2 * a.s : 2;
  cn.width = Math.max(1, Math.round(w * z));
  cn.height = Math.max(1, Math.round(h * z));
  cn.style.cssText = `width:${cn.width}px;max-width:100%;height:auto;flex:none;align-self:flex-start;background:#8884;image-rendering:pixelated`;
  c.imageSmoothingEnabled = false;
  c.drawImage(im, x, y, w, h, 0, 0, cn.width, cn.height);
}

function iconMenu() {
  full('Iconos de esta canción', box => {
    for (const k of ['dad', 'bf']) {
      const e = ent(k);
      el(box, 'b', LABEL[k] + ': ' + e.name);
      vista(box, e.icon, e.icon ? 'Barra de vida' : 'Barra de vida: sin icono propio');
      fileIn(box, (e.icon ? '✅ ' : '') + 'Icono de la barra de vida', async f => {
        e.icon = await asImage(f);
        await prepare({ kind: k, icon: e.icon });
        await saveScene();
        iconMenu()
});
      if (e.icon) vistaBarra(box, e, k);
      vistaFree(box, e);
      fileIn(box, (e.free ? '✅ ' : '') + 'Icono de Freeplay (una sola imagen)', async f => {
        e.free = await asImage(f);
        delete e.freeAnim;
        await saveScene();
        iconMenu();
      });
      if (e.free) btn(box, 'Quitar icono Freeplay (imagen)', async () => {
        delete e.free;
        await saveScene();
        iconMenu();
      });
      btn(box, (e.freeAnim ? '✅ ' : '') + '🎞 Icono de Freeplay animado (GIF o XML)', () => freeIconMenu(k, iconMenu));
      btn(box, '🔍 Tamaño en Freeplay', () => freeSize(k, iconMenu));
    }
    el(box, 'div', 'En Freeplay sale el del enemigo. Solo si importas un icono de Freeplay; el de la barra de vida ya no se usa solo.');
    btn(box, '✔ Listo', styleMenu, 'main');
  });
}

const
  SONIDOS = [
    ['scroll', 'Scroll del menú', 'sounds/scrollMenu'],
    ['ok', 'Confirmar (botón o canción)', 'sounds/confirmMenu'],
    ['loss', 'Al morir', 'shared/sounds/gameplay/gameover/fnf_loss_sfx'],
    ['over', 'Música de fondo estando muerto', 'shared/music/gameplay/gameover/gameOver'],
    ['retry', 'Al tocar Retry', 'shared/music/gameplay/gameover/gameOverEnd']];
function sndMenu(ks, volver) {
  full('Sonidos (.ogg)', box => {
    for (const [k, t] of SONIDOS.filter(q => ks.includes(q[0]))) {
      fileIn(box, t, async f => {
        if (!/\.ogg$/i.test(f.name)) throw Error('Elige un archivo .ogg');
        await dbPut('snd-' + k, f)      
});
      btn(box, 'Quitar: ' + t, async () => {
        await dbPut('snd-' + k, null);
        sndMenu(ks, volver)      
})
    }
    btn(box, '✔ Listo', volver, 'main')
  })
}
function styleMenu() {
  full('Estilo del mod', (box, close) => {
    el(box, 'h3', '🎮 Juego');
    btn(box, '⚔ Mecánicas (atacar, vida, muerte…)', () => typeof mecanicasHub === 'function' ? mecanicasHub() : mecMenu());
    btn(box, '💀 Game Over', () => deathMenu('bf'));
    el(box, 'h3', '🏹 Flechas');
    btn(box, '🎯 Texturas de flechas', () => importArrows(styleMenu));
    btn(box, '💥 Insta kill y notas de daño', () => specialMenu());
    el(box, 'h3', '🖼 Menús e imagen');
    btn(box, '📋 Menú principal (reordenar / extra)', () => typeof menuEditor === 'function' ? menuEditor(styleMenu) : say('Reinicia ModLab para cargar el editor de menú'));
    btn(box, '❤ Iconos (vida y Freeplay)', iconMenu);
    btn(box, '🔤 Letras y números (sick, good…)', lettersMenu);
    btn(box, '🔊 Sonidos del menú', () => sndMenu(['scroll', 'ok'], styleMenu));
    const w = mod.week;
    if (w) btn(box, w.solo ? '🖼 Story Menu: solo fondo ✅' : '🖼 Story Menu: solo fondo (quitar personajes)', () => {
      w.solo = !w.solo;
      save();
      styleMenu();
    });
    fileIn(box, (mod.icon ? '✅ ' : '') + 'Imagen del mod (_polymod_icon)', async f => {
      mod.icon = await asImage(f);
      save();
    });
    btn(box, 'Cerrar', close, 'main')
  })
}


/* animación de fallo de una dirección, por nombre o prefijo */
function animFallo(l, d) {
  const dir = ['left', 'down', 'up', 'right'][d];
  return l.find(a => {
    const n = (a.name + ' ' + (a.prefix || '')).toLowerCase();
    return n.includes('miss') && n.includes(dir)  
})
}
function deathMenu(uid) {
  full('Animación de muerte', box => {
    const l = media.get(uid)?.anims || [], volver = () => deathMenu(uid);
    for (const [n, t] of [['firstDeath', 'Caída'], ['deathLoop', 'En el piso'], ['deathConfirm', 'Retry']]) {
      const hay = l.some(a => a.name === n);
      btn(box, (hay ? '✅ Mover: ' : '❌ Falta: ') + t, () => hay ? posEditor(uid, n) : importChar(uid, volver))
    }
    importGameOver(box, uid, volver);
    btn(box, '🎬 Posición, fondo y Retry', () => hitboxMenu(uid));
    btn(box, '📥 Importar o cambiar animaciones', () => importChar(uid, volver));
    btn(box, '🔊 Sonidos de muerte', () => sndMenu(['loss', 'over', 'retry'], volver));
    btn(box, '✔ Volver', () => posEditor(uid), 'main')
  })
}
/* sonidos al probar: golpe y Retry una sola vez, música en bucle */
let sonando = [], antesMuerte = 0;
async function tocar(k, loop) {
  const st = antesMuerte, f = await dbGet('snd-' + k);
  if (!f || st !== antesMuerte) return null;
  const url = URL.createObjectURL(f), a = new Audio(url), soltar = () => URL.revokeObjectURL(url);
  /* retry y loss NUNCA en bucle; solo "over" puede loop */
  a.loop = !!loop && k === 'over';
  a.addEventListener('ended', soltar, { once: true });
  a.addEventListener('pause', soltar, { once: true });
  a.play().catch(soltar);
  return a
}
setInterval(async () => {
  if (typeof dead === 'undefined') return; /* principal.js aún no cargó */
  const st = !dead ? 0 : dead.confirm ? 2 : 1;
  if (st === antesMuerte) return;
  const prev = antesMuerte;
  antesMuerte = st;
  sonando.forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e) {} });
  sonando = [];
  /* retry: una sola vez al pasar a confirm; no loop ni doble */
  if (st === 2 && prev !== 2) {
    sonando.forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e) {} });
    sonando = [];
    const r = await tocar('retry', false);
    if (r) {
      try { r.loop = false; } catch (e) {}
      sonando.push(r);
    }
  }
  if (st === 1) {
    const
      musica = async () => {
        if (antesMuerte !== 1) return;
        const m = await tocar('over', true);
        if (m && antesMuerte === 1) sonando.push(m)      
},
      g = await tocar('loss', false);
    if (g) {
      sonando.push(g);
      g.onended = () => {
        if (antesMuerte === 1) musica()      
}    
} else musica()
  }
}, 60);

/* Game Over importado aparte: hoja completa, o GIF / XML+imagen por animación */
function importGameOver(box, uid, volver) {
  const e = byId(uid), TRES = [['firstDeath', 'Caída'], ['deathLoop', 'En el piso'], ['deathConfirm', 'Retry']];
  if (!e?.png) return el(box, 'div', 'Primero importa a tu Boyfriend; después podrás cargar su Game Over aparte.');
  const
    poner = async (nombres, datos) => {
      e.moves = { ...e.moves };
      for (const n of nombres) e.moves[n] = { ...e.moves[n], ...datos, prefix: undefined };
      await prepare(e);
      scene.custom = true;
      await saveScene()
    };
  const
    fila = (titulo, nombres) => {
      const d = el(box, 'details', null, 'mod');
      el(d, 'summary', titulo);
      const tmp = {};
      const par = async () => {
        if (tmp.png && tmp.xml) {
          await poner(nombres, tmp);
          volver()        
}      
};
      fileIn(d, 'Imagen (.png o .astc)', async f => {
        tmp.png = await asImage(f);
        await par()      
});
      fileIn(d, 'XML', async f => {
        tmp.xml = await f.text();
        await par()      
});
      if (nombres.length === 1) fileIn(d, 'O un GIF', async f => {
        const g = await gifCuadros(f), h = await hojaDe({ [nombres[0]]: g.cuadros }, 0);
        await poner(nombres, { png: h.png, xml: h.xml });
        const a = media.get(uid)?.anims.find(q => q.name === nombres[0]);
        if (a) a.fps = g.fps;
        volver()
      })
    };
  fila('Game Over completo (las 3 en una hoja)', TRES.map(q => q[0]));
  for (const [n, t] of TRES) fila('Solo: ' + t, [n])
}
/* recuadro donde se toca para Retry, en coordenadas del escenario */
function hitboxMenu(uid) {
  full('Hitbox de Retry', box => {
    const e = byId(uid), h = scene.retryBox || (scene.retryBox = { x: e.x - 100, y: e.y - 350, w: 200, h: 200 });
    el(box, 'div', 'Arrastra el recuadro. No se ve al jugar.');
    const cn = el(box, 'canvas'), c = cn.getContext('2d');
    cn.width = 1280;
    cn.height = 720;
    cn.style.cssText = 'width:100%;min-height:0;flex:none;touch-action:none';
    const
      pintar = () => {
        c.fillStyle = '#222';
        c.fillRect(0, 0, 1280, 720);
        const d0 = dead;
        dead = { at: -1e9 };
        for (const q of [...scene.list].sort((a, b) => a.z - b.z)) drawEnt(c, q);
        dead = d0;
        c.fillStyle = '#f003';
        c.strokeStyle = 'red';
        c.lineWidth = 6;
        c.fillRect(h.x, h.y, h.w, h.h);
        c.strokeRect(h.x, h.y, h.w, h.h)
      };
    const
      mover = ev => {
        if (!ev.buttons) return;
        const k = 1280 / cn.clientWidth;
        h.x = ev.offsetX * k - h.w / 2;
        h.y = ev.offsetY * k - h.h / 2;
        pintar()
      };
    cn.onpointerdown = ev => {
      cn.setPointerCapture(ev.pointerId);
      mover(ev)    
};
    cn.onpointermove = mover;
    cn.onpointerup = () => saveScene();
    const
      talla = (dw, dh) => () => {
        const w = Math.max(40, h.w + dw), a = Math.max(40, h.h + dh);
        h.x -= (w - h.w) / 2;
        h.y -= (a - h.h) / 2;
        h.w = w;
        h.h = a;
        pintar();
        saveScene()
      };
    const g = el(box, 'div', null, 'grid');
    btn(g, '↔ Más ancho', talla(40, 0));
    btn(g, '↔ Menos ancho', talla(-40, 0));
    btn(g, '↕ Más alto', talla(0, 40));
    btn(g, '↕ Menos alto', talla(0, -40));
    btn(box, 'Quitar hitbox (usar botón)', () => {
      delete scene.retryBox;
      saveScene();
      deathMenu(uid)    
});
    btn(box, '✔ Listo', () => {
      saveScene();
      deathMenu(uid)    
}, 'main');
    pintar()
  })
}
/* lista de capas: la de arriba es la que se ve al frente */
/* Capas abajo: miniaturas correctas + arrastre fluido para reordenar (sin seleccionar texto) */
function thumbCapa(c, q, size) {
  const m = media.get(q.uid);
  if (!m) return;
  const a = m.anims?.find(x => x.name === 'idle' || x.name === 'danceLeft') || m.anims?.[0];
  const img = a?.img || m.img;
  if (!img) return;
  let f = a?.frames?.[0];
  if (!f || f.w == null) f = { x: 0, y: 0, w: img.width || img.videoWidth || size, h: img.height || img.videoHeight || size };
  const fw = Math.max(1, f.w || f.fw || size), fh = Math.max(1, f.h || f.fh || size);
  const k = size / Math.max(fw, fh);
  const dw = fw * k, dh = fh * k;
  try {
    c.drawImage(img, f.x || 0, f.y || 0, fw, fh, (size - dw) / 2, (size - dh) / 2, dw, dh);
  } catch (e) { /* imagen aún no lista */ }
}

function capas() {
  let strip = document.getElementById('capas-strip');
  if (strip) {
    strip.remove();
    bar();
    return;
  }
  const host = document.getElementById('stage') || document.body;
  strip = el(host, 'div');
  strip.id = 'capas-strip';
  strip.style.cssText = 'position:absolute;left:0;right:0;bottom:0;z-index:40;display:flex;gap:8px;align-items:stretch;padding:8px;background:#120c20ee;overflow-x:auto;min-height:104px;user-select:none;-webkit-user-select:none;touch-action:pan-x;';

  const order = () => [...scene.list].sort((a, b) => b.z - a.z);
  const applyZ = list => {
    list.forEach((o, j) => { o.z = (list.length - j) * 100; });
    scene.custom = true;
    saveScene();
    dirty = true;
  };

  /* estado de arrastre fuera de pintar() para no perderlo al redibujar */
  let drag = null; /* { uid, startX, fromIdx, ghost, pointerId } */

  const clearGhost = () => {
    if (drag?.ghost) { try { drag.ghost.remove(); } catch (e) {} }
    if (drag) drag.ghost = null;
  };

  const pintar = () => {
    const l = order();
    strip.textContent = '';
    const salir = btn(strip, '✖', () => { clearGhost(); drag = null; strip.remove(); bar(); });
    salir.style.cssText = (salir.style.cssText || '') + ';flex:none;min-width:44px;user-select:none;';
    l.forEach((q, i) => {
      const card = el(strip, 'div');
      card.dataset.uid = q.uid;
      card.style.cssText = 'flex:none;width:92px;text-align:center;touch-action:none;border-radius:8px;padding:4px;user-select:none;-webkit-user-select:none;cursor:grab;transition:transform .12s ease,box-shadow .12s ease;' + (q.uid === sel ? 'outline:2px solid #ffd23f;background:#ffd23f22;' : 'outline:1px solid #fff3;');
      if (drag && drag.uid === q.uid) card.style.opacity = '0.35';
      const nom = el(card, 'div', (LABEL[q.kind] || q.kind) + (q.name ? ': ' + q.name : ''));
      nom.style.cssText = 'font-size:11px;line-height:1.2;max-height:28px;overflow:hidden;user-select:none;pointer-events:none;';
    });
  };

  strip.onpointerdown = ev => {
    const card = ev.target.closest?.('[data-uid]');
    if (!card || !strip.contains(card)) return;
    if (ev.button && ev.button !== 0) return;
    ev.preventDefault();
    const uid = card.dataset.uid;
    const l = order();
    const idx = l.findIndex(o => o.uid === uid);
    if (idx < 0) return;
    strip.setPointerCapture(ev.pointerId);
    const ghost = card.cloneNode(true);
    ghost.style.cssText = 'position:fixed;pointer-events:none;z-index:99999;width:92px;opacity:0.92;transform:scale(1.06);box-shadow:0 10px 28px #000c;border-radius:8px;background:#1a1230;outline:2px solid #ffd23f;';
    document.body.appendChild(ghost);
    ghost.style.left = (ev.clientX - 46) + 'px';
    ghost.style.top = (ev.clientY - 48) + 'px';
    drag = { uid, startX: ev.clientX, fromIdx: idx, ghost, pointerId: ev.pointerId, moved: false };
    card.style.opacity = '0.35';
  };

  strip.onpointermove = ev => {
    if (!drag || drag.pointerId !== ev.pointerId) return;
    if (Math.abs(ev.clientX - drag.startX) > 8) drag.moved = true;
    if (drag.ghost) {
      drag.ghost.style.left = (ev.clientX - 46) + 'px';
      drag.ghost.style.top = (ev.clientY - 48) + 'px';
    }
    if (!drag.moved) return;
    /* indicador visual: resalta la tarjeta bajo el dedo */
    const cards = [...strip.querySelectorAll('[data-uid]')];
    for (const n of cards) {
      n.style.transform = '';
      n.style.boxShadow = '';
    }
    const over = cards.find(n => {
      const r = n.getBoundingClientRect();
      return ev.clientX >= r.left && ev.clientX <= r.right && n.dataset.uid !== drag.uid;
    });
    if (over) {
      over.style.transform = 'scale(1.04)';
      over.style.boxShadow = '0 0 0 2px #8af';
    }
  };

  const endDrag = ev => {
    if (!drag || (ev && drag.pointerId !== ev.pointerId)) return;
    const { uid, startX, moved, ghost } = drag;
    const clientX = ev?.clientX ?? startX;
    clearGhost();
    drag = null;
    if (!moved || Math.abs(clientX - startX) < 14) {
      /* tap: seleccionar */
      sel = uid;
      strip.remove();
      bar();
      dirty = true;
      return;
    }
    const cards = [...strip.querySelectorAll('[data-uid]')];
    let targetIdx = -1;
    for (let i = 0; i < cards.length; i++) {
      const r = cards[i].getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right) { targetIdx = i; break; }
    }
    if (targetIdx < 0) {
      /* soltó fuera: insertar según posición X relativa al strip */
      const sr = strip.getBoundingClientRect();
      const rel = clientX - sr.left + strip.scrollLeft;
      let acc = 44; /* botón salir */
      targetIdx = cards.length - 1;
      for (let i = 0; i < cards.length; i++) {
        acc += 100;
        if (rel < acc) { targetIdx = i; break; }
      }
    }
    const l = order();
    const from = l.findIndex(o => o.uid === uid);
    if (from >= 0 && targetIdx >= 0 && from !== targetIdx) {
      const [item] = l.splice(from, 1);
      l.splice(Math.min(targetIdx, l.length), 0, item);
      applyZ(l);
    }
    pintar();
  };

  strip.onpointerup = endDrag;
  strip.onpointercancel = endDrag;

  pintar();
}

function seleccionarCapa() {
  const l = [...scene.list].sort((a, b) => b.z - a.z);
  full('Seleccionar capa', box => {
    el(box, 'div', 'Toca la capa que quieres editar (útil si está tapada).');
    l.forEach(q => {
      const fila = el(box, 'div');
      fila.style.cssText = 'display:flex;gap:8px;align-items:center;margin:6px 0;user-select:none;';
      const cn = el(fila, 'canvas'), c = cn.getContext('2d');
      cn.width = cn.height = 48;
      cn.style.cssText = 'width:48px;height:48px;flex:none;background:#0004;border-radius:4px;';
      thumbCapa(c, q, 48);
      btn(fila, (LABEL[q.kind] || q.kind) + (q.name ? ': ' + q.name : ''), () => {
        sel = q.uid;
        closeModal(true);
        bar();
        dirty = true;
      }).style.flex = '1';
    });
    btn(box, 'Cerrar', () => closeModal(true), 'main');
  });
}
