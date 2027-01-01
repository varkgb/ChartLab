/* latencia: lo que se ve y se graba sigue a lo que se OYE; ajuste manual para Bluetooth */
const
  retraso = () => ((ac.outputLatency || ac.baseLatency || 0) * 1000 + (+localStorage.getItem('ajusteAudio') || 0)) * rate;
function clock() {
  if (rate !== 1) return (ac.currentTime - t0) * 1000 * rate - retraso();
  const a = (ac.currentTime - t0) * 1000, n = performance.now();
  if (off === null || Math.abs(a - (n - off)) > 80) off = n - a; else off += (n - a - off) * .05;
  return n - off - retraso()
}

function fit() {
  maxL = 0;
  const A = audEnd();
  let end = A || 60000;
  for (const k in notes) {
    notes[k].sort((a, b) => a.t - b.t);
    for (const o of notes[k]) {
      maxL = Math.max(maxL, o.l || 0);
      if (!A) end = Math.max(end, o.t + 2000)    
}
  }
  len = end;
  $('seek').max = len;
  dirty = true
}

function start() {
  if (cineH.antes()) return;
  if (srcs.length) stop(); /* nunca dos audios encima */
  off = null;
  ac = ac || new AudioContext();
  ac.resume();
  t0 = ac.currentTime - cur / 1000 / rate;
  playing = true;
  for (const [key, a] of Object.entries(aud)) if (a && !(onlyVoices && key === 'inst') && cur / 1000 < a.buf.duration) {
    const n = ac.createBufferSource();
    n.buffer = a.buf;
    n.playbackRate.value = rate;
    n.connect(ac.destination);
    n.start(cur < 0 ? t0 : 0, Math.max(0, cur) / 1000);
    srcs.push(n)
  }
  $('play').textContent = '⏸ Pausa';
  $('pb').textContent = '⏸'
}

function reset() {
  stop();
  clearTimeout(retry);
  hits = miss = 0;
  combo = 0;
  pop = null;
  health = .5;
  if (dead) {
    dead = null;
    $('bar').style.display = 'none';
    $('pb').style.display = ''  
}
  held = {};
  foe = [0, 0, 0, 0];
  sing = {};
  for (const k in touches) delete touches[k];
  if (typeof propAnimRun !== 'undefined') for (const k in propAnimRun) delete propAnimRun[k];
  done = new Set(list().filter(o => o.t < from));
  cur = Math.max(-1500, from - 1500);
  dirty = true; /* pinta el frame 0 antes de reproducir */
  score()
}

function judge() {
  const L = list();
  for (let k = first(L, cur - 500); k < L.length; k++) {
    const o = L[k];
    if (o.t > cur) break;
    if (done.has(o)) continue;
    if (o.hoja || (o.k && (String(o.k).startsWith('canta-') || String(o.k).startsWith('tercera:')))) {
      done.add(o);
      const hold = Math.max(holdSingMs(), o.l || 0);
      let quien = extraOf(o);
      if (!quien && o.hoja) {
        const L = (scene.carriles || []).find(c => c.id === o.hoja);
        const id = L?.quien?.startsWith('canta-') ? L.quien.slice(6) : (L?.quien || '');
        if (id) quien = scene.list.find(e => e.id === id || e.uid === id) || null;
      }
      if (!quien) quien = scene.list.find(e => e.kind === 'extra') || null;
      sing[quien?.uid || quien?.kind || 'extra'] = { d: o.d % 4, at: cur, to: cur + hold };
      /* no iluminar strums del enemigo ni cantar dad */
    } else if (o.d > 3) {
      done.add(o);
      const hold = Math.max(holdSingMs(), o.l || 0);
      const quien = extraOf(o);
      if (!quien) foe[o.d % 4] = cur + hold;
      sing[quien?.uid || quien?.kind || 'dad'] = { d: o.d % 4, at: cur, to: cur + hold };
    } else if (typeof esKindCanto === 'function' && esKindCanto(o.k)) {
      done.add(o);
      const hold = Math.max(holdSingMs(), o.l || 0);
      const quien = extraOf(o) || scene.list.find(e => e.kind === 'gf');
      sing[quien?.uid || quien?.kind || 'gf'] = { d: o.d % 4, at: cur, to: cur + hold };
    }
    else if (cur - o.t > 160) {
      done.add(o);
      if (badNote(o)) continue;
      const cfg = mod.specialCfg?.[o.k];
      const esMust = o.k === 'musthit' || cfg?.efecto === 'musthit';
      miss++;
      combo = 0;
      sing.bf = { d: o.d % 4, at: cur, to: cur + holdSingMs(), miss: 1 };
      if (esMust) {
        health = 0;
        score();
        if (mode === 'h' && canDie) return die();
      } else {
        health = Math.max(0, health - .05);
        score();
        if (health <= 0 && mode === 'h' && canDie) return die();
      }
    }
  }
}

/* Animación de vida: la vida REAL se aplica al instante.
   healthAnim solo mueve la barra VISUAL hacia el valor real.
   Si hay un heal a mitad de un drenaje fluido, la barra cambia de rumbo
   hacia el nuevo real (no se “rellena” al valor viejo ni se cancela el daño). */
let healthAnim = null, hurtShakeUntil = 0;
/* tiempo que se mantiene la pose tras golpear una nota (ms). Editable en Ritmo. */
function holdSingMs() {
  const v = scene?.singHoldMs;
  if (v != null && v >= 50) return v;
  const ls = +localStorage.getItem('fnf-singHold');
  if (ls >= 50) return ls;
  return 650;
}
const HOLD_SING_MS = 650; /* valor por defecto; usar holdSingMs() en runtime */

function cfgNota(o) {
  const k = o.k || '';
  if (typeof esKindCanto === 'function' ? esKindCanto(k) : /^(gfsing|gf-sing|canta-|tercera:)/i.test(k)) return null;
  return (mod.specialCfg && mod.specialCfg[k]) || (
    k === 'instakill' ? { efecto: 'kill' } :
    k === 'hurt' ? { efecto: 'dano', dano: 20, anim: 'seco' } :
    k === 'heal' ? { efecto: 'heal', cura: 15, anim: 'fluido' } :
    k === 'musthit' ? { efecto: 'musthit' } :
    /^(kill|death|mine)$/i.test(k) || /insta[-_]?kill|death[-_]?note/i.test(k) ? { efecto: 'kill' } :
    /^(hurt|damage)$/i.test(k) || /veneno|poison/i.test(k) ? { efecto: 'dano', dano: 20, anim: 'seco' } :
    null
  );
}

/* ms de la animación visual: cfg.animMs (segundos en UI) o default 600 ms */
function msAnimVida(cfg) {
  if (cfg?.animMs != null && cfg.animMs > 0) return Math.max(50, cfg.animMs * 1000);
  return 600;
}

/* Aplica el valor real YA y, si es fluido, anima la barra desde lo que se ve ahora. */
function animarVida(destino, cfg) {
  const shown = healthShown();
  health = destino; /* lógica de juego siempre al día */
  const fluido = cfg?.anim === 'fluido' || cfg?.shake;
  if (fluido) {
    healthAnim = { from: shown, to: destino, at: performance.now(), ms: msAnimVida(cfg) };
  } else {
    healthAnim = null;
  }
  if (cfg?.shake) hurtShakeUntil = performance.now() + 220;
}

function aplicarEfectoNota(o) {
  const cfg = cfgNota(o);
  if (!cfg) return;
  const ef = cfg.efecto || 'dano';
  if (ef === 'kill') {
    health = 0;
    healthAnim = null;
    return;
  }
  if (ef === 'dano') {
    const pct = (cfg.dano ?? 20) / 100;
    animarVida(Math.max(0, health - pct), cfg);
    if (cfg.hitAnim) window.hurtHitAnim = { cfg: cfg.hitAnim, at: performance.now() };
    return;
  }
  if (ef === 'heal') {
    const pct = (cfg.cura ?? 15) / 100;
    animarVida(Math.min(1, health + pct), cfg);
    return;
  }
  if (ef === 'mecanica' && typeof mecTocar === 'function') {
    const id = cfg.mecanica === 'attack' ? 'ChAttack' : 'ChDodge';
    try { mecTocar(id); } catch (e) { }
  }
}

function healthShown() {
  if (!healthAnim) return health;
  const t = Math.min(1, (performance.now() - healthAnim.at) / healthAnim.ms);
  /* ease-out suave */
  const e = 1 - (1 - t) * (1 - t);
  const v = healthAnim.from + (healthAnim.to - healthAnim.from) * e;
  if (t >= 1) {
    healthAnim = null;
    return health;
  }
  dirty = true;
  return v;
}

function hit(d) {
  held[d] = (held[d] || 0) + 1;
  const o = list().find(o => o.d === d && !done.has(o) && Math.abs(o.t - cur) <= 160);
  if (!o) { dirty = true; return; }
  done.add(o);
  const cfg = cfgNota(o);
  const ef = cfg?.efecto;
  if (ef === 'kill' || ef === 'dano' || badNote(o)) {
    if (typeof sonarNota === 'function') sonarNota(o.k);
    aplicarEfectoNota(o);
    if (health <= 0 && mode === 'h' && canDie) die();
  } else if (ef === 'heal' || ef === 'musthit' || ef === 'mecanica' || ef === 'evento') {
    if (typeof sonarNota === 'function') sonarNota(o.k);
    aplicarEfectoNota(o);
    hits++;
    combo++;
    const df = Math.abs(o.t - cur);
    pop = { at: cur, combo, key: df < 45 ? 'sick' : df < 90 ? 'good' : df < 135 ? 'bad' : 'shit' };
    if (ef !== 'heal') {
      /* curación de nota normal: actualiza real y redirige la visual */
      const shown = healthShown();
      health = Math.min(1, health + .025);
      if (healthAnim) healthAnim = { from: shown, to: health, at: performance.now(), ms: healthAnim.ms };
    }
    sing.bf = { d, at: cur, to: cur + Math.max(holdSingMs(), o.l || 0) };
    score();
  } else {
    hits++;
    combo++;
    const df = Math.abs(o.t - cur);
    pop = { at: cur, combo, key: df < 45 ? 'sick' : df < 90 ? 'good' : df < 135 ? 'bad' : 'shit' };
    const shown = healthShown();
    health = Math.min(1, health + .025);
    /* si había un drenaje visual en curso, redirige hacia el nuevo real en vez de cortarlo */
    if (healthAnim) {
      healthAnim = { from: shown, to: health, at: performance.now(), ms: Math.min(healthAnim.ms, 400) };
    } else {
      healthAnim = null;
    }
    sing.bf = { d, at: cur, to: cur + Math.max(holdSingMs(), o.l || 0) };
    score();
  }
  dirty = true;
}

function leave() {
  screen.orientation?.lock?.('portrait').catch(() => { });
  closeModal();
  stop();
  soltarFondo();
  if (typeof cineAppStop === 'function') cineAppStop();
  cineH.reset();
  clearTimeout(retry);
  dead = null;
  testing = false;
  mode = 'edit';
  $('stage').style.display = 'none';
  $('test').textContent = '🎮 Probar';
  cur = Math.max(0, from);
  $('seek').value = cur;
  try {
    screen.orientation.unlock()  
} catch (e) { }
  document.documentElement.requestFullscreen?.().catch(() => { });
  say('Modo edición')
}

function setLen(v) {
  v = Math.max(0, Math.min(999, Math.round(v * 100) / 100));
  if (v) last.l = +(v * stepMs(last)).toFixed(3); else delete last.l;
  maxL = Math.max(maxL, last.l || 0);
  save();
  showLen();
  say(v ? `Nota larga x${v} (${Math.round(last.l)} ms)` : 'Nota normal')
}

