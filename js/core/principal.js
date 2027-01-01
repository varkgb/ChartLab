
const $ = i => document.getElementById(i), cv = $('c'), g = cv.getContext('2d', { alpha: false });
const COL = ['#c24b99', '#00ffff', '#12fa05', '#f9393f'], ANG = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
const
  DIFS = ['easy', 'normal', 'hard', 'erect', 'nightmare'],
  vacias = () => Object.fromEntries(DIFS.map(k => [k, []]));
let notes = vacias(), events = [], hist = [], cur = 0, playing = false, testing = false, len = 60000;
let ac, srcs = [], t0 = 0, hits = 0, miss = 0, done = new Set(), held = {};
const esErect = () => /erect|nightmare/.test($('dif').value);
const
  TRACK = {
    inst: 'Instrumental (Inst)',
    voices: 'Voces (de los dos, o solo del jugador)',
    foe: 'Voces del enemigo (opcional, si vienen separadas)',
    instE: 'Erect: instrumental (opcional)',
    voicesE: 'Erect: voces (opcional)',
    foeE: 'Erect: voces del enemigo (opcional)',
    instP: 'Pico Mix: instrumental (opcional)',
    voicesP: 'Pico Mix: voces (opcional)',
    foeP: 'Pico Mix: voces del enemigo (opcional)'  
};
const pistas = Object.fromEntries(Object.keys(TRACK).map(k => [k, null]));
/* en erect/nightmare suena su propia música si la cargaste */
const pista = k => pistas[esErect() && (pistas.instE || pistas.voicesE || pistas.foeE) ? k + 'E' : k];
const
  aud = {
    get inst() {
      return pista('inst')    
},
    get voices() {
      return pista('voices')    
},
    get foe() {
      return pista('foe')    
}  
};
const audEnd = () => Math.max(0, ...Object.values(aud).map(a => a ? a.buf.duration * 1000 : 0));
const
  bpm = () => Math.max(1, (esErect() && +$('bpmE').value) || +$('bpm').value || 120),
  list = () => notes[$('dif').value],
  bpmFoe = () => +$('bpmf').value > 0 ? +$('bpmf').value : bpm();
const say = s => $('msg').textContent = s;

/* Velocidades base alineadas a V-Slice (con el factor de dibujo corregido, 1–1.5 se siente normal) */
const speeds = { easy: 1.1, normal: 1.4, hard: 1.7, erect: 2.1, nightmare: 2.5 };
try {
  const s = JSON.parse(localStorage.getItem('fnf'));
  if (s) {
    notes = { ...vacias(), ...s.notes };
    events = s.events;
    $('bpm').value = s.bpm;
    $('bpmE').value = s.bpmE || '';
    $('bpmf').value = s.bpmf || '';
    Object.assign(speeds, s.speeds);
    $('spd').value = speeds.normal;
    $('name').value = s.name
  }
} catch (e) { }


let W = 0, H = 0, G, spr = [], dirty = true, off = null, maxL = 0, lastSeek = 0;

const
  geo = () => {
    const w = W / nCols();
    /* px de prueba = spd directo para igualar scrollSpeed del juego (sin factor extra) */
    return { W, H, w, line: testing ? H - 70 : H * .25, px: testing ? (+$('spd').value || 1) * H / 720 : w * 1.1 / (15000 / bpm()) }
  };
const lane = (d, x3) => d >= 4 && carrilX() ? { x: (d - 3.5 + (x3 ? 4 : 0)) * W * .05, w: W * .05 } : d < 4 ? { x: W * .4 + (d + .5) * W * .15, w: W * .15 } : { x: (d - 3.5) * W * .1, w: W * .1 };

new ResizeObserver(resize).observe(cv);

let rate = 1, onlyVoices = false;

/* pointermove no marca dirty en cada pixel: solo al soltar/tocar o en input (evita lag al arrastrar) */
for (const ev of ['pointerdown', 'pointerup', 'input', 'change', 'click']) document.addEventListener(ev, () => dirty = true);
let _moveDirtyT = 0;
document.addEventListener('pointermove', () => {
  const n = performance.now();
  if (n - _moveDirtyT < 32) return; /* ~30 fps de redibujado máximo al arrastrar */
  _moveDirtyT = n;
  dirty = true;
});
let recOn = false;


const score = () => say(`Aciertos: ${hits}   Fallos: ${miss}`);


$('play').onclick = () => playing ? stop() : start();
let mode = 'edit', foe = [0, 0, 0, 0], sing = {}, from = 0, health = .5, dead = null, canDie = true, retry = 0;
try {
  canDie = localStorage.getItem('fnf-die') !== 'no'
} catch (e) { }




$('test').onclick = () => {
  if (testing) return leave();
  stop();
  modal('¿Cómo quieres probar las flechas?', (box, close) => {
    const l = el(box, 'label'), c = document.createElement('input');
    c.type = 'checkbox';
    l.append(c, ' Empezar desde donde estoy (si no, desde el inicio)');
    const begin = () => {
      from = c.checked && list().some(o => o.t >= cur) ? cur : 0    
};
    if (!list().length) el(box, 'div', `Ojo: la dificultad "${$('dif').value}" no tiene notas. Cámbiala arriba.`);
    btn(box, '📱 Vertical (preview)', () => {
      close();
      begin();
      mode = 'v';
      testing = true;
      $('test').textContent = '✖ Salir';
      reset();
      (async () => {
        if (typeof cineAppOnTestStart === 'function') await cineAppOnTestStart();
        start();
      })();
}, 'main');
    btn(box, '🔄 Horizontal (completo + editor)', () => {
      close();
      begin();
      openStage()    
}, 'main');
    btn(box, 'Cancelar', close)
  })
};
$('seek').oninput = e => {
  const was = playing;
  stop();
  cur = +e.target.value;
  if (was) start()
};

let down = null;
const touches = {};
cv.onpointerdown = e => {
  cv.setPointerCapture(e.pointerId);
  const { w } = geo();
  if (testing) {
    if (e.offsetX < W * .4) return;
    const d = Math.min(3, Math.floor((e.offsetX - W * .4) / (W * .15)));
    touches[e.pointerId] = d;
    hit(d);
    return
  }
  down = { x: e.offsetX, y: e.offsetY, ly: e.offsetY, moved: false }
};
cv.onpointermove = e => {
  if (testing) {
    if (e.pointerId in touches) for (const p of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) slide(e.pointerId, Math.max(0, Math.min(3, Math.floor((p.offsetX - W * .4) / (W * .15)))));
    return
  }
  if (!down) return;
  if (Math.abs(e.offsetY - down.y) > 10) down.moved = true;
  if (down.moved) {
    stop();
    cur = Math.max(0, Math.min(len, cur - (e.offsetY - down.ly) / geo().px));
    down.ly = e.offsetY;
    $('seek').value = cur
  }
};
cv.onpointerup = cv.onpointercancel = e => {
  if (e.pointerId in touches) {
    held[touches[e.pointerId]]--;
    delete touches[e.pointerId];
    return  
}
  if (!down || down.moved || e.type === 'pointercancel') {
    down = null;
    return  
}
  const { w, line, px } = geo(), col = Math.min(nCols() - 1, Math.floor(down.x / w)), x = col > 7 ? carrilX() : null, d = x ? col - 4 : col < 4 ? col + 4 : col - 4;
  const
    gb = col < 4 || x ? bpmFoe() : bpm(),
    s = 240000 / gb / +$('snap').value,
    raw = cur + (down.y - line) / px,
    t = +(Math.round(raw / s) * s).toFixed(3);
  down = null;
  if (t < 0) return;
  snapshot();
  const L = list(), i = L.findIndex(o => o.hoja === x?.id && o.d === d && Math.abs(o.t - raw) < s * .6);
  if (i >= 0) L.splice(i, 1); else {
    const o = { t, d };
    if (x) { o.hoja = x.id; if (x.quien) o.k = x.quien }
    if ($('ntype').value && d < 4) o.k = $('ntype').value;
    const h = +$('hold').value;
    if (h) {
      o.l = +(h * 15000 / gb).toFixed(3);
      maxL = Math.max(maxL, o.l)    
}
    L.push(o);
    L.sort((a, b) => a.t - b.t);
    last = o
  }
  showLen();
  save()
};
let last = null, rep_ = 0;
const stepMs = o => 15000 / (o.d < 4 ? bpm() : bpmFoe()), lenOf = o => +((o.l || 0) / stepMs(o)).toFixed(2);
const hasLast = () => !!last && list().includes(last);


const
  need = () => hasLast() || (say('Primero pon una flecha; el largo cambia la última que pusiste.'), false);
for (const [id, dir] of [['lp', .1], ['lm', -.1]]) {
  const b = $(id), end = () => {
    clearTimeout(rep_);
    clearInterval(rep_)  
};
  b.onpointerdown = e => {
    e.preventDefault();
    end();
    if (testing || !need()) return;
    snapshot();
    setLen(lenOf(last) + dir);
    rep_ = setTimeout(() => {
      rep_ = setInterval(() => hasLast() ? setLen(lenOf(last) + dir * 5) : end(), 120)    
}, 450)
  };
  b.onpointerup = b.onpointercancel = b.onpointerleave = end;
  b.oncontextmenu = e => e.preventDefault()
}
$('ln').onchange = () => {
  if (!need()) return showLen();
  snapshot();
  setLen(+$('ln').value || 0)
};
$('undo').onclick = () => {
  const h = hist.pop();
  if (h) {
    notes[h[0]] = JSON.parse(h[1]);
    last = null;
    showLen();
    save()  
}
};
['bpm', 'bpmf', 'bpmE', 'name'].forEach(i => $(i).onchange = save);
$('spd').onchange = () => {
  speeds[$('dif').value] = +$('spd').value || 1.6;
  save()
};
$('dif').onchange = () => {
  stop();
  $('spd').value = speeds[$('dif').value];
  last = null;
  showLen();
  fit()
};

$('aud').onclick = () => modal('Audio de la canción', (box, close) => {
  el(box, 'div', 'Carga el instrumental y las voces (.ogg o .mp3). Suenan juntos.');
  extrasAudio(box);
  const junto = pistas.inst?.name?.startsWith('junto ');
  for (const k in TRACK) {
    if (junto && ['inst', 'voices', 'foe'].includes(k)) continue; // ya van en el audio combinado
    const
      st_ = () => pistas[k] ? '✅ ' + pistas[k].name : 'sin cargar',
      t = el(box, 'b', TRACK[k]),
      info = el(box, 'div', st_()),
      i = el(box, 'input');
    i.type = 'file';
    i.accept = 'audio/ogg,audio/mpeg,audio/mp3,.ogg,.mp3,audio/*';
    i.onchange = async () => {
      const f = i.files[0];
      if (!f) return;
      stop();
      info.textContent = 'Cargando…';
      try {
        const a = await f.arrayBuffer();
        ac = ac || new AudioContext();
        const b = await decodificar(a.slice(0));
        const bytes = new Uint8Array(a.slice(0));
        pistas[k] = {
          buf: b,
          name: f.name,
          ogg: /\.ogg$/i.test(f.name) ? bytes : null,
          mp3: /\.mp3$/i.test(f.name) ? bytes : null,
          audio: bytes,
          ext: /\.ogg$/i.test(f.name) ? 'ogg' : (/\.mp3$/i.test(f.name) ? 'mp3' : (f.name.split('.').pop() || 'ogg'))
        };
        keepAudio(k, f);
        fit();
        if (!k.startsWith('inst')) setTimeout(() => analizar(b), 100);
        info.textContent = st_() + (pistas[k].ogg || pistas[k].mp3 ? '' : ' (para exportar usa .ogg o .mp3)')
      }
      catch (x) {
        info.textContent = 'No pude leer ese audio. Prueba con .ogg o .mp3.'      
}
    };
    btn(box, 'Quitar ' + TRACK[k], () => {
      stop();
      pistas[k] = null;
      keepAudio(k, null);
      fit();
      i.value = '';
      info.textContent = st_()    
})
  }
  btn(box, '✔ Listo', close, 'main')
});
/* Normaliza kind de nota: gfsing/canta = canto, no daño */
function esKindCanto(k) {
  if (!k) return false;
  const s = String(k).toLowerCase();
  return s === 'gfsing' || s === 'gf-sing' || s === 'gf_sing' || s === 'girlfriend' ||
    s.startsWith('canta-') || s.startsWith('tercera:') || /^(gf|extra)[-_]?sing/.test(s);
}
function normalizarKindNota(k) {
  if (!k || k === 'normal' || k === 'default' || k === 'alt') return '';
  if (esKindCanto(k)) return String(k);
  const s = String(k).toLowerCase();
  if (/^(instakill|kill|death|mine)$/i.test(s) || /(^|[^a-z])(insta[-_]?kill|death[-_]?note)([^a-z]|$)/i.test(s)) return 'instakill';
  if (/^(hurt|damage|dano|harm)$/i.test(s) || /veneno|poison|toxin/i.test(s)) return 'hurt';
  return k;
}

function registrarEspecialesDeNotas(notasObj) {
  const hallados = {};
  for (const dif of Object.keys(notasObj || {})) {
    for (const o of notasObj[dif] || []) {
      if (!o.k || o.k === 'alt' || o.k === 'normal') continue;
      const orig = o.k;
      const nk = normalizarKindNota(o.k);
      if (nk === 'instakill' || nk === 'hurt') {
        o.k = nk;
        hallados[nk] = (hallados[nk] || 0) + 1;
      } else {
        hallados[orig] = (hallados[orig] || 0) + 1;
      }
    }
  }
  mod.specialCfg = mod.specialCfg || {};
  for (const k of Object.keys(hallados)) {
    if (k === 'instakill') mod.specialCfg[k] = mod.specialCfg[k] || { efecto: 'kill', dano: 100, anim: 'seco', scale: 1 };
    else if (k === 'hurt') mod.specialCfg[k] = mod.specialCfg[k] || { efecto: 'dano', dano: 20, anim: 'seco', scale: 1 };
    else if (k === 'heal') mod.specialCfg[k] = mod.specialCfg[k] || { efecto: 'heal', cura: 15, anim: 'fluido', scale: 1 };
    else if (k === 'musthit') mod.specialCfg[k] = mod.specialCfg[k] || { efecto: 'musthit', scale: 1 };
    else {
      /* kind desconocido del chart: se registra como custom de daño por defecto (el usuario lo cambia) */
      mod.specialCfg[k] = mod.specialCfg[k] || { nombre: k, efecto: 'dano', dano: 20, anim: 'seco', scale: 1 };
    }
  }
  try { syncNtypeOptions?.(); } catch (e) { }
  return hallados;
}

function aplicarMetadata(j) {
  if (!j.timeChanges && !j.songName && !j.playData) throw Error('No parece un metadata.json de V-Slice');
  const bpm0 = j.timeChanges?.[0]?.bpm;
  if (bpm0) {
    const actual = +$('bpm').value || 120;
    const usar = actual === bpm0 || confirm(`BPM del metadata: ${bpm0}\nBPM actual: ${actual}\n\n¿Usar el BPM del metadata?`);
    if (usar) {
      const erect = j.playData?.difficulties?.includes('erect');
      $(erect ? 'bpmE' : 'bpm').value = bpm0;
    }
  }
  if (j.songName) $('name').value = j.songName;
  const c = j.playData?.characters;
  if (c) {
    for (const [k, p] of [['bf', 'player'], ['gf', 'girlfriend'], ['dad', 'opponent']]) {
      if (c[p] && !ent(k).png) ent(k).id = ent(k).name = c[p];
    }
    saveScene();
  }
  save();
  dirty = true;
  const bpmTxt = bpm0 ? ` BPM ${bpm0}` : '';
  return `Metadata: ${j.songName || 'sin nombre'}${bpmTxt}`;
}

function aplicarChart(j) {
  if (!j.notes || typeof j.notes !== 'object') throw Error('No parece un chart.json de V-Slice (falta notes)');
  /* Acepta cualquier dificultad (hard solo, erect, etc.) aunque no esté en DIFS base */
  const keys = Object.keys(j.notes).filter(k => Array.isArray(j.notes[k]));
  if (!keys.length) throw Error('El chart no tiene listas de notas');
  const soloErect = !['easy', 'normal', 'hard'].some(k => (j.notes[k] || []).length);
  /* copiar notas normalizando kinds dañinos y forzando números */
  const incoming = {};
  for (const dif of keys) {
    incoming[dif] = (j.notes[dif] || []).map(o => {
      if (!o || typeof o !== 'object') return null;
      const n = { t: +o.t || 0, d: +o.d || 0, l: +o.l || 0 };
      const rawK = o.k ?? o.kind ?? o.type ?? '';
      const nk = normalizarKindNota(rawK);
      if (nk) n.k = nk;
      else if (rawK && rawK !== 'normal' && rawK !== 'default') n.k = String(rawK);
      if (String(rawK).startsWith('tercera:')) {
        const L = scene.carriles || (scene.carriles = []), quien = String(rawK).slice(8) ? 'canta-' + String(rawK).slice(8) : '';
        if (!L.length) L.push({ id: 'custom1', nombre: 'Carril 1', quien });
        n.hoja = L[0].id; delete n.k; if (quien) n.k = quien;
      }
      return n;
    }).filter(Boolean);
  }
  notes = soloErect ? { ...notes, ...incoming } : { ...vacias(), erect: notes.erect || [], nightmare: notes.nightmare || [], ...incoming };
  if (!soloErect) events = (j.events || []).map(evDeJuego);
  for (const k in speeds) {
    const s = j.scrollSpeed?.[k] || j.scrollSpeed?.default;
    if (s) speeds[k] = deJuego(s);
  }
  /* Cambiar a la dificultad que tenga más notas (ej. chart solo hard → seleccionar hard) */
  const mejor = Object.keys(incoming).sort((a, b) => (incoming[b]?.length || 0) - (incoming[a]?.length || 0))[0];
  if (mejor) {
    const sel = $('dif');
    if (sel && ![...sel.options].some(o => o.value === mejor || o.textContent === mejor)) {
      const opt = document.createElement('option');
      opt.value = mejor;
      opt.textContent = mejor;
      sel.append(opt);
    }
    if (sel) sel.value = mejor;
  }
  $('spd').value = speeds[$('dif').value] || speeds[mejor] || 1.6;
  cur = 0;
  hist = [];
  window.Hist?.chart.reinicia();
  fit();
  const hallados = registrarEspecialesDeNotas(notes);
  save();
  dirty = true;
  const total = Object.values(incoming).reduce((a, b) => a + b.length, 0);
  const esp = Object.entries(hallados).map(([k, n]) => `${k}×${n}`).join(', ');
  return `Chart: ${total} notas en «${mejor || '?'}»` + (esp ? `. Especiales: ${esp}` : '. Sin notas insta-kill/daño/veneno');
}

$('open').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (j.timeChanges || (j.songName && j.playData)) {
      say(aplicarMetadata(j));
    } else {
      say(aplicarChart(j) + '. Si falta el BPM, importa también el metadata.');
    }
  } catch (x) {
    say(x.message || 'Ese archivo no es chart ni metadata de V-Slice.');
  }
  e.target.value = '';
};

function importarMenu() {
  full('Importar chart o metadata', box => {
    el(box, 'div', 'Elige qué quieres cargar. Chart = flechas y eventos. Metadata = nombre, BPM y personajes. Puedes traer los dos (elige ambos archivos).');
    el(box, 'h3', '1. Solo chart (.json)');
    fileIn(box, 'Chart de la canción', async f => {
      const j = JSON.parse(await f.text());
      say(aplicarChart(j));
    });
    el(box, 'h3', '2. Solo metadata (.json)');
    fileIn(box, 'Metadata de la canción', async f => {
      const j = JSON.parse(await f.text());
      say(aplicarMetadata(j));
    });
    el(box, 'h3', '3. Chart + metadata a la vez');
    fileIn(box, 'Elige los dos JSON (chart y metadata)', async fs => {
      let chart, meta, msgs = [];
      for (const f of fs) {
        const j = JSON.parse(await f.text());
        if (j.notes) chart = j;
        else if (j.timeChanges || j.songName) meta = j;
      }
      if (meta) msgs.push(aplicarMetadata(meta));
      if (chart) msgs.push(aplicarChart(chart));
      if (!msgs.length) throw Error('No reconocí chart ni metadata en esos archivos.');
      say(msgs.join(' · '));
    }, true);
    el(box, 'h3', '4. Mod completo (.zip)');
    fileIn(box, 'ZIP de un mod V-Slice', async f => {
      closeModal(true);
      await importarMod(f);
    });
    el(box, 'div', 'Tip: en Its a Me las notas de veneno se importan como dano (hurt). Las alt se conservan como animacion alternativa.');
    btn(box, '✔ Listo', closeModal, 'main');
  });
}




let dl = null;
if (window.claude) claude.use('downloads').then(x => dl = x);
const ES = { easy: 'Fácil', normal: 'Medio', hard: 'Difícil', erect: 'Erect', nightmare: 'Nightmare' };
const enc = o => new TextEncoder().encode(typeof o === 'string' ? o : JSON.stringify(o, null, 2));
const
  slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const songName = () => $('name').value.trim() || 'cancion';

const
  source = () => list().length ? $('dif').value : DIFS.reduce((a, b) => notes[b].length > notes[a].length ? b : a);

/* ---------- ventanas ---------- */


let modalEl = null;



/* ---------- escena: mundo de 1280x720, y del mundo = y de pantalla + 230 ---------- */
const OY = 230, DEF = { bf: [989.5, 885, 300], dad: [335, 885, 200], gf: [751.5, 787, 100] };
const LABEL = { bf: 'Jugador', dad: 'Enemigo', gf: 'GF', prop: 'Objeto', bg: 'Escena' };
const blank = k => ({ uid: k, kind: k, id: k, name: k, x: DEF[k][0], y: DEF[k][1], z: DEF[k][2], s: 1, flip: false });
let
  scene = { stageId: 'mi-escenario', custom: false, list: [blank('gf'), blank('dad'), blank('bf')] },
  editing = false,
  sel = null,
  drag = null;
/* caja donde de verdad se ve (incluye el offset de idle): para tocar y resaltar */
const cajaVista = e => {
  const [x, y, w, h] = rect(e), an = media.get(e.uid)?.anims, a = an?.find(q => q.name === 'idle') || an?.[0];
  return a ? [x - a.offsets[0] * e.s, y - a.offsets[1] * e.s, w, h] : [x, y, w, h]
};
const ent = k => scene.list.find(e => e.kind === k), byId = u => scene.list.find(e => e.uid === u);
DEF.extra = [640, 885, 250];
LABEL.extra = 'Personaje extra';
const media = new MediaMap();
const
  idb = (m, fn) => new Promise((ok, no) => {
    DBP.then(db => {
      const r = indexedDB.open(db, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('p');
      r.onerror = () => no(r.error);
      r.onsuccess = () => {
        const t = r.result.transaction('p', m), q = fn(t.objectStore('p'));
        t.oncomplete = () => {
          r.result.close();
          ok(q.result)        
};
        t.onerror = () => no(t.error)
      }
    }, no)
  });
const
  saveScene = () => (window.Hist?.escena.anota(), idb('readwrite', o => o.put(scene, 'scene')).catch(err => {
    const quota = err && (err.name === 'QuotaExceededError' || /quota/i.test(String(err)));
    say(quota ? 'Sin espacio para la escena. Exporta el mod o borra imágenes pesadas.' : 'No pude guardar la escena en este navegador.');
  }));



const SING = ['singLEFT', 'singDOWN', 'singUP', 'singRIGHT'];
/* solo los movimientos que el editor usa; ataques, esquivar, fallos y demás quedan fuera */
const
  DEATH = ['firstDeath', 'deathLoop', 'deathConfirm'],
  USED = ['idle', 'danceLeft', 'danceRight', ...SING, ...DEATH];
const
  EXTRA = /miss|attack|shoot|dodge|\bhit\b|\bhey\b|scare|shock|hurt|taunt|burp|throw|cheer|\bpre\b|hold|\bend\b|\balt\b|censor|trail|trans|shak|blink|laugh|dies|death|dead|confirm/i;
const baseName = f => f.name.replace(/\d+$/, '');
const words = n => n.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');


/* prefijo que no atrape otras animaciones que empiecen igual */
const exactPrefix = a => a.frames[0].name.slice(a.prefix.length).startsWith('0') ? a.prefix + '0' : a.prefix;
const icons = {};



/* personajes: x,y = pies (centro abajo). objetos y escena: esquina superior izquierda */
const isChar = e => e.kind in DEF;



/* ---------- vista horizontal ---------- */
const st = $('stage'), sc = $('sc'), h2 = sc.getContext('2d', { alpha: false });
let SW = 0, SH = 0, K = 1, OX = 0, OT = 0, rot = false;

addEventListener('resize', layout);
/* coordenadas lógicas: 0..1280 x 0..720 */

const PX = i => 640 + [-357, -163, 163, 357][i], PY = 597;


sc.onpointerdown = e => {
  e.preventDefault();
  if (dead) return;
  sc.setPointerCapture(e.pointerId);
  const [x, y] = point(e);
  dirty = true;
  if (editing) {
    const
      hits_ = [...scene.list].sort((a, b) => b.z - a.z).filter(q => {
        const [a, b, w, h] = cajaVista(q);
        return x >= a && x <= a + w && y >= b && y <= b + h      
});
    const q = hits_.find(q => q.uid === sel) || hits_[0];
    sel = q?.uid || null;
    drag = q ? { q, id: e.pointerId, x0: q.x, y0: q.y, dx: q.x - x, dy: q.y - y } : null;
    bar();
    return
  }
  if (!playing || y < 300) return;
  const d = stageLane(x);
  touches[e.pointerId] = d;
  hit(d)
};
sc.onpointermove = e => {
  if (!editing) {
    if (e.pointerId in touches) for (const p of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) slide(e.pointerId, stageLane(point(p)[0]));
    return
  }
  if (!drag || drag.id !== e.pointerId) return;
  const [x, y] = point(e);
  drag.q.x = Math.round(x + drag.dx);
  drag.q.y = Math.round(y + drag.dy);
  scene.custom = true;
  dirty = true
};
sc.onpointerup = sc.onpointercancel = e => {
  if (e.pointerId in touches) {
    held[touches[e.pointerId]]--;
    delete touches[e.pointerId];
    dirty = true  
}
  if (drag?.id === e.pointerId) {
    drag = null;
    saveScene();
    bar()  
}
};






$('pb').onclick = pauseMenu;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing && !dead) {
    mode === 'h' ? pauseMenu() : stop()  
}
});

/* ---------- importar ---------- */


const ext = (files, x) => [...files].find(f => f.name.toLowerCase().endsWith('.' + x));
const base = f => f.name.replace(/\.[^.]+$/, '');


/* ---------- ritmo y velocidad ---------- */
const beatCfg = () => ({ every: 1, delay: 0, power: .2, ...scene.beat });
const phase = (t, m) => ((t % m) + m) % m;




/* ---------- exportar escena como mod ---------- */

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const px0 = a => a.f[0].name.slice(a.prefix.length).startsWith('0') ? a.prefix + '0' : a.prefix;


/* ---------- flechas propias (noteStyle) ---------- */
const DN = ['left', 'down', 'up', 'right'], COLN = ['purple', 'blue', 'green', 'red'];
let skin = {};
const bases = fr => [...new Set(fr.map(f => f.name.replace(/\d+$/, '')))];



/* spr: 0-3 notas, 4-7 receptor quieto, 8-11 presionado, 12-15 acierto. Cada lienzo mide 1.6 veces la flecha */

const put = (i, x, y, z = G, c = g) => c.drawImage(spr[i], x - z * .8, y - z * .8, z * 1.6, z * 1.6);
/* receptor: quieto, presionado o acierto */
const rec = (d, press, lit) => lit ? 12 + d : press ? 8 + d : 4 + d;



/* ---------- movimientos del personaje ---------- */
const
  MOVES = [
    ['idle', 'Quieto (idle)'],
    ['singLEFT', 'Izquierda'],
    ['singDOWN', 'Abajo'],
    ['singUP', 'Arriba'],
    ['singRIGHT', 'Derecha'],
    ['firstDeath', 'Muerte (caída)'],
    ['deathLoop', 'Muerto (se repite)'],
    ['deathConfirm', 'Reintentar']];
const
  whole = (img, name) => ({ name, x: 0, y: 0, w: img.width, h: img.height, rot: false, fx: 0, fy: 0, fw: img.width, fh: img.height });


/* ---------- deslizar el dedo entre flechas ---------- */

const stageLane = x => x < 380 ? 0 : x < 640 ? 1 : x < 900 ? 2 : 3;

/* ---------- barra de vida, iconos y muerte ---------- */







/* ---------- notas especiales (se leen del campo "k" del chart) ---------- */
const badNote = o => {
  if (o.d >= 4) return false;
  const k = o.k || '';
  const cfg = mod.specialCfg?.[k];
  if (k === 'heal' || k === 'musthit') return false;
  if (cfg && (cfg.efecto === 'heal' || cfg.efecto === 'musthit' || cfg.efecto === 'evento' || cfg.efecto === 'mecanica')) return false;
  return /kill|death|mine|hurt|damage|instakill/i.test(k) || cfg?.efecto === 'dano' || cfg?.efecto === 'kill';
};

/* ---------- editor de posición de personaje ---------- */

let pStep = 5, posFromH = false;


const
  ANAME = { idle: 'Parado', singLEFT: '◀ Izquierda', singDOWN: '▼ Abajo', singUP: '▲ Arriba', singRIGHT: '▶ Derecha' },
  AORD = Object.keys(ANAME);


/* ---------- ASTC -> PNG usando la GPU del teléfono ---------- */

/* ---------- agregar nuevo ---------- */


/* ---------- chartear tocando ---------- */
const extraOf = o => {
  if (!o?.k) return null;
  if (o.k.startsWith('canta-')) return scene.list.find(e => 'canta-' + e.id === o.k) || null;
  if (/^gfsing$|^gf-sing$|^gf_sing$/i.test(o.k)) return scene.list.find(e => e.kind === 'gf') || null;
  if (o.k.startsWith('tercera:')) {
    const id = o.k.slice(8);
    return scene.list.find(e => e.id === id || e.uid === id) || null;
  }
  return null;
};


$('rec').onclick = recMenu;

/* ---------- quitar chart ---------- */
$('del').onclick = () => modal('¿Quitar el chart?', (box, close) => {
  el(box, 'div', 'Se borran las notas y eventos de todas las dificultades. La música, los personajes y los scripts se quedan.');
  btn(box, 'Sí, quitar', () => {
    stop();
    notes = vacias();
    events = [];
    hist = [];
    window.Hist?.chart.reinicia();
    last = null;
    cur = 0;
    fit();
    showLen();
    save();
    close();
    say('Chart quitado.')
  }, 'main');
  btn(box, 'No', close)
});

/* ---------- recuperar lo guardado ---------- */
const
  keepAudio = (k, f) => idb('readwrite', o => f ? o.put({ blob: f, name: f.name }, `aud-${mod.cur}-${k}`) : o.delete(`aud-${mod.cur}-${k}`)).catch(() => say('No pude guardar el audio en este navegador.'));
const dbGet = k => idb('readonly', o => o.get(k)), dbPut = (k, v) => idb('readwrite', o => o.put(v, k));



$('dif').addEventListener('change', save);

/* ---------- mod y semana ---------- */
let
  mod = {
    folder: '',
    cur: 'c1',
    week: { name: 'MI SEMANA', color: '#F9CF51', title: null },
    songs: [{ id: 'c1', name: $('name').value }]  
};
const
  state = () => ({
    notes,
    events,
    bpm: $('bpm').value,
    bpmE: $('bpmE').value,
    bpmf: $('bpmf').value,
    speeds: { ...speeds },
    name: $('name').value,
    dif: $('dif').value  
});


$('song').onchange = async () => {
  await openSong($('song').value);
  say('Canción abierta.')
};
const clean = t => t.trim().replace(/[\\/:*?"<>|.]+/g, '-');
$('mod').onclick = slotsMenu;

$('week').onclick = () => weekMenu();
$('chars').onclick = () => {
  if (testing) leave();
  stop();
  modal('Personajes y escenario', (box, close) => {
    const stage_ = fn => async () => {
      close();
      await openStage();
      closeModal();
      fn()    
};
    btn(box, '📥 Importar personaje, fondo u objeto', importarTodo, 'main');
    btn(box, '📐 Posición de las animaciones', () => posEditor('bf'));
    btn(box, '🎬 Acomodar el escenario', stage_(edit));
    btn(box, '🧩 Crear sprites + XML con mis dibujos', spriteMaker);
    btn(box, 'Cerrar', close)
  })
};

/* la camara sigue al que canta, si el chart no trae sus propios enfoques */



$('zip').onclick = () => {
  if (testing) leave();
  saveZip()
};
$('name').addEventListener('change', save);

/* ---------- menu de historia ---------- */
const toPng = async f => /\.astc$/i.test(f.name) ? astcToPng(f) : f;
const SLOTS = ['Izquierda (enemigo)', 'Centro (jugador)', 'Derecha (GF)'];




/* ---------- utilidades ---------- */
const
  sel_ = (box, label, opts, val) => {
    el(box, 'div', label);
    const s = el(box, 'select');
    const list = opts && opts.length ? opts : [['', '—']];
    for (const [v, t] of list) el(s, 'option', t).value = v;
    s.value = val != null && val !== '' ? String(val) : list[0][0];
    /* si el valor no existe en las opciones, el navegador deja el primero */
    if (s.selectedIndex < 0) s.selectedIndex = 0;
    return s
  };
const
  inp_ = (box, label, type, val) => {
    el(box, 'div', label);
    const i = el(box, 'input');
    i.type = type;
    if (val != null) i.value = val;
    if (type === 'number') {
      i.step = 'any';
      i.style.width = '100%'    
}
    return i
  };
const full = (title, build) => modal(title, (box, close) => {
  box.classList.add('full');
  build(box, close)
});
const cvBlob = c => new Promise(r => c.toBlob(r, 'image/png'));

const asImage = async f => {
  const q = await toPng(f);
  (await createImageBitmap(q)).close(); // solo valida: libera ya
  return q
};
/* junta imagenes sueltas en una hoja con su XML */






function velNow() {
  let v = +$('spd').value || 1;
  for (const q of past()) if (q.e === 'ScrollSpeed') {
    const d = (q.v.duration || 0) * 15 / bpm();
    v += (q.v.scroll - v) * (d > 0 ? Math.min(1, (cur - q.t) / 1000 / d) : 1)  
}
  return v
}
const PX_MS = .45; /* constante de V-Slice */
const aJuego = v => +(v / PX_MS).toFixed(3), deJuego = v => +(v * PX_MS).toFixed(3);
const evDeJuego = q => {
  if (!q) return q;
  if (q.v?.modlabDif) return (({ modlabDif, ...v }) => evDeJuego({ ...q, v, d: modlabDif.split(',') }))(q.v);
  if (q.e === 'ScrollSpeed' && q.v?.absolute) return { ...q, v: { ...q.v, scroll: deJuego(q.v.scroll) } };
  /* Subtítulos de otros charts → ChText legible en ModLab */
  if (q.e === 'Add Subtitle' || q.e === 'AddSubtitle') {
    const text = q.v?.value1 || q.v?.text || '';
    return { t: q.t, e: 'ChText', v: { text, color: '#ffffff', size: 28, y: 560, dur: 2.5, out: 0.3 } };
  }
  return q;
};
const FIJOS = ['FocusCamera', 'ZoomCamera', 'ScrollSpeed', 'SetCameraBop', 'ChMove', 'ChArrow', 'ChFollow', 'ChChangeChar', 'ChAngle', 'ChProp'];
/* lo puesto al inicio (<= 50 ms) ya está aplicado desde el frame 0 */
/* mientras suena la canción, la lista se calcula una sola vez por cuadro */
let pastT, pastE, pastN, pastR;
const past = () => {
  if (playing && pastT === cur && pastE === events && pastN === events.length + difAct()) return pastR;
  pastT = playing ? cur : NaN;
  pastE = events;
  pastN = events.length + difAct();
  return pastR = evAqui()
  .filter(q => q.t <= cur || (q.t <= 50 && (FIJOS.includes(q.e) || q.e === 'ChFade')))
  .sort((a, b) => a.t - b.t)
  .map(q => q.t > 50 ? q : FIJOS.includes(q.e) ? { ...q, t: -1e9 } : q.e === 'ChFade' && cur < q.t ? { ...q, t: cur } : q)
};






/* ---------- notas especiales con textura ---------- */
/* Por defecto + las custom que el usuario agregue (mod.specialCfg) */
const KINDS_BASE = {
  instakill: 'Insta kill',
  hurt: 'Daño',
  heal: 'Curar vida',
  musthit: 'Obligatoria (si la dejas = muerte)'
};
const KINDS = new Proxy(KINDS_BASE, {
  get(t, k) {
    if (k in t) return t[k];
    if (mod?.specialCfg?.[k]?.nombre) return mod.specialCfg[k].nombre;
    return k;
  },
  has(t, k) { return k in t || !!(mod?.specialCfg?.[k]); },
  ownKeys(t) {
    const extra = Object.keys(mod?.specialCfg || {}).filter(k => !(k in t));
    return [...Object.keys(t), ...extra];
  },
  getOwnPropertyDescriptor(t, k) {
    if (k in t || mod?.specialCfg?.[k]) return { enumerable: true, configurable: true };
  }
});
let noteTex = {}, hudImg = {}, pop = null, combo = 0;

function syncNtypeOptions() {
  const sel = $('ntype');
  if (!sel) return;
  const cur = sel.value;
  sel.textContent = '';
  el(sel, 'option', 'Tipo: normal').value = '';
  for (const k of Object.keys(KINDS_BASE)) {
    el(sel, 'option', KINDS_BASE[k]).value = k;
  }
  for (const k of Object.keys(mod.specialCfg || {})) {
    if (KINDS_BASE[k]) continue;
    el(sel, 'option', '✦ ' + (mod.specialCfg[k].nombre || k)).value = k;
  }
  sel.value = [...sel.options].some(o => o.value === cur) ? cur : '';
}





/* ---------- letras y numeros ---------- */
const
  HUD = {
    sick: ['SICK', 'judgementSick', .65],
    good: ['GOOD', 'judgementGood', .65],
    bad: ['BAD', 'judgementBad', .65],
    shit: ['SHIT', 'judgementShit', .65],
    ready: ['READY', 'countdownTwo', 1],
    set: ['SET', 'countdownOne', 1],
    go: ['GO!', 'countdownGo', 1]  
};
for (let i = 0; i < 10; i++)HUD['num' + i] = [String(i), 'comboNumber' + i, .5];




/* ---------- iconos ---------- */



$('style').onclick = () => {
  if (testing) leave();
  stop();
  styleMenu()
};

/* ---------- varios guardados ---------- */
const
  index = (m, fn) => new Promise((ok, no) => {
    const r = indexedDB.open('charter-index', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction('p', m), q = fn(t.objectStore('p'));
      t.oncomplete = () => {
        r.result.close();
        ok(q.result)      
};
      t.onerror = () => no(t.error)
    }
  });
const
  slotInfo = async () => await index('readonly', o => o.get('slots')) || { active: 'charter-fnf', list: [{ db: 'charter-fnf' }] };
const DBP = slotInfo().then(s => s.active, () => 'charter-fnf');
const setSlots = s => index('readwrite', o => o.put(s, 'slots'));




/* ---------- chart automatico (sorpresa) ---------- */



/* ---------- crear hoja de sprites + XML ---------- */

$('evs').onclick = () => {
  if (testing) leave();
  evT = Math.max(0, cur);
  eventList()
};
$('auto').onclick = () => {
  if (testing) leave();
  autoMenu()
};
/* la app en pantalla completa */
document.addEventListener('click', e => {
  if (mode !== 'h' && !document.fullscreenElement && !e.target.closest('label,input[type=file]')) document.documentElement.requestFullscreen?.().catch(() => { })
});

fit();
refresh();
let recuperado = false;
loadScene().then(restore).then(ok => recuperado = ok).then(loadStyle).finally(() => window.listo = recuperado);
draw();

$('detbpm').onclick = async () => {
  const a = aud.inst || aud.voices || aud.foe;
  if (!a) return say('Primero carga el audio.');
  const b = $('detbpm');
  b.disabled = true;
  b.textContent = 'Analizando…';
  try {
    const n = detectarBpm(await analizar(a.buf).promesa), v = n < 100 ? 1.4 : n < 140 ? 1.7 : 2.1;
    if (confirm(`BPM aproximado: ${n}\nVelocidad recomendada: ${v}\n¿Aplicar ambos?`)) {
      $(esErect() ? 'bpmE' : 'bpm').value = n;
      speeds[$('dif').value] = v;
      $('dif').dispatchEvent(new Event('change'));
      save();
      dirty = true
    }
  }
  catch (e) {
    say('No pude analizar ese audio.')  
} finally {
    b.disabled = false;
    b.textContent = '🔎 Analizar BPM'  
}
};
$('lat').onclick = () => {
  const actual = +localStorage.getItem('ajusteAudio') || 0;
  modal('⏱ Ajuste de latencia / offset', box => {
    el(box, 'div', 'Si usas audífonos Bluetooth o notas y música no van a la par, ajusta aquí (en milisegundos).');
    el(box, 'small', 'Notas llegan ANTES que el sonido → sube el número (ej. +80 / +120).\nNotas llegan DESPUÉS → bájalo (ej. −40).');
    const n = inp_(box, 'Offset (ms)', 'number', actual);
    n.step = 5;
    n.style.fontSize = '1.3em';
    const prev = el(box, 'div', 'Actual: ' + actual + ' ms');
    n.oninput = () => { prev.textContent = 'Nuevo: ' + (+n.value || 0) + ' ms'; };
    const fila = el(box, 'div');
    fila.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
    btn(fila, '−50', () => { n.value = (+n.value || 0) - 50; n.oninput(); });
    btn(fila, '−10', () => { n.value = (+n.value || 0) - 10; n.oninput(); });
    btn(fila, '+10', () => { n.value = (+n.value || 0) + 10; n.oninput(); });
    btn(fila, '+50', () => { n.value = (+n.value || 0) + 50; n.oninput(); });
    btn(fila, '0 (reset)', () => { n.value = 0; n.oninput(); });
    btn(box, '✔ Guardar', () => {
      localStorage.setItem('ajusteAudio', +n.value || 0);
      closeModal();
      say('Offset guardado: ' + (+n.value || 0) + ' ms');
    }, 'main');
    btn(box, 'Cancelar', closeModal);
  });
};

/* presets de personajes: se guardan en IndexedDB con su imagen, XML, posición y escala */
const ponerPresets = l => index('readwrite', o => o.put(l, 'presets'));
/* presets comunes a todos los mods; recupera los que quedaron dentro de este */
const
  leerPresets = async () => {
    const
      l = await index('readonly', o => o.get('presets')) || [],
      v = await idb('readonly', o => o.get('presets')) || [];
    if (!v.length) return l;
    const t = [...l, ...v];
    await ponerPresets(t);
    await idb('readwrite', o => o.delete('presets'));
    return t
  };
async function presetUI(box, uid, otra) {
  el(box, 'b', 'Presets');
  const busca = el(box, 'input');
  busca.placeholder = 'Buscar preset…';
  busca.oninput = () => {
    for (const o of sel.options) o.hidden = o.disabled = !o.text.toLowerCase().includes(busca.value.toLowerCase());
    if (sel.selectedOptions[0]?.disabled) sel.value = [...sel.options].find(o => !o.disabled)?.value ?? ''
  };
  const sel = el(box, 'select'), msg = el(box, 'div', ''), di = t => msg.textContent = t;
  let l = [];
  const
    pintar = async () => {
      l = await leerPresets();
      sel.textContent = '';
      if (!l.length) el(sel, 'option', '(todavía no hay presets)').value = '';
      l.forEach((p, i) => el(sel, 'option', p.grupo + ' / ' + p.nombre).value = i)
    };
  const
    hacer = (t, fn) => btn(box, t, async () => {
      try {
        await fn(byId(uid), sel.value !== '' && l[sel.value])      
} catch (x) {
        di('Error con el preset: ' + x.message)      
}
    });
  hacer('📂 Importar desde preset', async (e, p) => {
    if (!p) return di('Primero guarda un preset con 💾.');
    const { uid: _, kind, ...d } = p.datos;
    for (const k in e) if (k !== 'uid' && k !== 'kind') delete e[k];
    Object.assign(e, d);
    media.delete(e.uid);
    delete icons[e.kind];
    await prepare(e);
    scene.custom = true;
    await saveScene();
    di('✅ Preset importado.');
    otra()
  });
  hacer('💾 Guardar como preset', async e => {
    if (!e?.png && !e?.split) return di('Primero importa la imagen de este personaje.');
    const grupo = prompt('Nombre del grupo (ej. Enemigos)');
    if (!grupo) return;
    const nombre = prompt('Nombre del personaje', e.name || '') || 'sin nombre';
    const { uid: _, kind, ...datos } = e;
    await ponerPresets([...await leerPresets(), { grupo, nombre, datos }]);
    await pintar();
    sel.value = l.length - 1;
    di('✅ Preset guardado.')
  });
  hacer('🗑 Borrar preset elegido', async (e, p) => {
    if (!p || !confirm('¿Borrar ese preset?')) return;
    l.splice(sel.value, 1);
    await ponerPresets(l);
    await pintar()
  });
  await pintar().catch(x => di('No pude leer los presets: ' + x.message))
}
/* saltar a un segundo exacto */
{
  const i = document.createElement('input'), s = $('seek');
  i.type = 'number';
  i.min = 0;
  i.inputMode = 'decimal';
  i.placeholder = 'Ir al segundo…';
  s.after(i);
  i.onfocus = () => i.placeholder = '0 a ' + Math.floor(s.max / 1000) + ' s';
  i.onchange = () => {
    if (i.value === '') return;
    s.value = Math.max(0, i.value * 1000);
    s.oninput({ target: s })  
}
}
