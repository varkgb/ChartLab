/* ---------- oído del bot: corre aparte (Worker) para que la pantalla no se pegue ---------- */
const NOMBRE = 'Labi', oidos = new WeakMap();
function oirSenal(d, sr, avisar) {
  const
    N = 512,
    H = 128,
    ms = H / sr * 1000,
    F = [],
    E = [],
    C = [],
    re = new Float64Array(N),
    im = new Float64Array(N),
    tabla = (n, f) => Float64Array.from({ length: n }, (_, i) => f(2 * Math.PI * i / N)),
    win = tabla(N, a => .5 - .5 * Math.cos(a)),
    cs = tabla(N / 2, a => Math.cos(-a)),
    sn = tabla(N / 2, a => Math.sin(-a));
  let prev = new Float64Array(N / 2), m = new Float64Array(N / 2);
  const total = Math.ceil(d.length / H);
  for (let q = 0; q < total; q++) {
    const p = q * H - N / 2;
    let e = 0;
    for (let i = 0; i < N; i++) {
      const v = d[p + i] || 0;
      e += v * v;
      re[i] = v * win[i];
      im[i] = 0    
}
    for (let i = 1, j = 0; i < N; i++) {
      let b = N >> 1;
      for (; j & b; b >>= 1)j ^= b;
      j |= b;
      if (i < j) {
        const t = re[i];
        re[i] = re[j];
        re[j] = t      
}    
}
    for (let l = 2; l <= N; l *= 2) {
      const h = l / 2, s = N / l;
      for (let i = 0; i < N; i += l)for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h, c = cs[k * s], z = sn[k * s], x = re[b] * c - im[b] * z, y = re[b] * z + im[b] * c;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y
      }
    }
    let f = 0, num = 0, den = 0;
    for (let k = 2; k < N / 2; k++) {
      const a = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
      m[k] = Math.log1p(a);
      f += Math.max(0, m[k] - prev[k]);
      if (k * sr / N < 3500) {
        num += k * a;
        den += a      
}
    }
    [prev, m] = [m, prev];
    F.push(f);
    E.push(Math.sqrt(e / N));
    C.push(den ? num / den : 0);
    if (avisar && !(q % 800)) avisar(q / total)
  }
  /* volumen cada 4 ms: sirve para clavar el momento exacto de cada golpe */
  const paso = Math.round(sr * .004), env = [];
  for (let i = 0; i < d.length; i += paso) {
    let s = 0;
    for (let j = i; j < i + paso; j++)s += (d[j] || 0) ** 2;
    env.push(Math.log(.004 + Math.sqrt(s / paso)))  
}
  const orden = v => [...v].sort((a, b) => a - b);
  return {
    F,
    E,
    C,
    env,
    eMs: paso / sr * 1000,
    ms,
    tope: orden(E)[Math.floor(E.length * .98)] || .001,
    med: orden(F)[F.length >> 1] || 1  
}
}
function senal(buf) {
  const
    a = buf.getChannelData(0),
    b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a,
    k = buf.sampleRate >= 32000 ? 2 : 1,
    d = new Float32Array(Math.floor(a.length / k));
  for (let i = 0; i < d.length; i++) {
    const j = i * k;
    d[i] = k === 2 ? (a[j] + a[j + 1] + b[j] + b[j + 1]) / 4 : (a[j] + b[j]) / 2  
}
  return { d, sr: buf.sampleRate / k }
}
function analizar(buf) {
  let q = oidos.get(buf);
  if (q) return q;
  oidos.set(buf, q = { r: null, p: 0 });
  q.promesa = new Promise((ok, no) => {
    const
      listo = r => ok(q.r = r),
      aqui = () => setTimeout(() => {
        try {
          const s = senal(buf);
          listo(oirSenal(s.d, s.sr))        
} catch (e) {
          oidos.delete(buf);
          no(e)        
}      
}, 80);
    try {
      const
        url = URL.createObjectURL(new Blob([`${oirSenal}\nonmessage=e=>postMessage({r:oirSenal(e.data.d,e.data.sr,p=>postMessage({p}))})`], { type: 'text/javascript' })),
        w = new Worker(url),
        s = senal(buf),
        fin = () => {
          w.terminate();
          URL.revokeObjectURL(url)        
};
      w.onmessage = e => {
        if (e.data.r) {
          fin();
          listo(e.data.r)        
} else q.p = e.data.p      
};
      w.onerror = () => {
        fin();
        aqui()      
};
      w.postMessage(s, [s.d.buffer])
    } catch (e) {
      aqui()    
}
  });
  return q
}
/* k = exigencia (menos = más golpes), hueco = ms mínimos entre golpes */
function ataques(r, k, hueco) {
  const { F, E, C, env, eMs, ms, tope, med } = r, out = [], w = Math.round(100 / ms), v = Math.max(2, Math.round(25 / ms));
  let ult = -1e9;
  for (let i = 1; i < F.length - 1; i++) {
    let top = true, s = 0, n = 0;
    for (let j = Math.max(0, i - v); j <= i + v && j < F.length; j++)if (F[j] > F[i]) top = false;
    if (!top || i * ms - ult < hueco) continue;
    for (let j = Math.max(0, i - w); j <= i + w && j < F.length; j++) {
      s += F[j];
      n++    
}
    const fuerza = (F[i] - s / n) / med;
    if (fuerza < k * .35 || Math.max(E[i], E[i + 2] || 0, E[i + 4] || 0) < tope * .07) continue;
    let j = i + 4;
    while (j < E.length && E[j] > Math.max(E[i + 4] * .55, tope * .07)) j++;
    let c = 0;
    for (let q = i + 1; q < i + 8; q++)c += C[q] || 0;
    let t = i * ms, sube = .3;
    for (let x = Math.max(1, Math.round((i * ms - 30) / eMs)); x <= (i * ms + 30) / eMs && x < env.length; x++)if (env[x] - env[x - 1] > sube) {
      sube = env[x] - env[x - 1];
      t = x * eMs    
}
    out.push({ t, dur: (j - i) * ms, tono: c, fuerza });
    ult = i * ms
  }
  return out
}
/* 1) autocorrelación para hallar el pulso  2) ajuste fino con los ataques y la envolvente */
function detectarBpm(r) {
  const { F, env, eMs, ms } = r, n = F.length;
  const v = F.map((x, i) => {
    let s = 0, c = 0;
    for (let j = Math.max(0, i - 20); j <= Math.min(n - 1, i + 20); j++, c++) s += F[j];
    return Math.max(0, x - s / c);
  });
  const w = v.map((x, i) => 4 * x + 2 * ((v[i - 1] || 0) + (v[i + 1] || 0)) + ((v[i - 2] || 0) + (v[i + 2] || 0)));
  const ac = l => {
    const a = Math.floor(l), f = l - a;
    let s = 0, cnt = 0;
    for (let i = 0; i + a + 1 < n; i++) {
      s += w[i] * (w[i + a] * (1 - f) + w[i + a + 1] * f);
      cnt++;
    }
    return s / Math.max(1, cnt);
  };
  const prior = b => Math.exp(-.5 * (Math.log2(b / 128) / 1.05) ** 2);
  let best = -1, base = 120;
  for (let b = 70; b <= 200; b += .25) {
    const l = 60000 / b / ms;
    const s = (ac(l) + .55 * ac(l / 2) + .45 * ac(l * 2) + .2 * ac(l * 3) + .15 * ac(l * 4)) * prior(b);
    if (s > best) { best = s; base = b; }
  }
  const on = ataques(r, .7, 80);
  let fino = base; best = 0;
  for (let b = base * .97; b <= base * 1.03; b += .01) {
    let x = 0, y = 0, x2 = 0, y2 = 0, x3 = 0, y3 = 0;
    for (const o of on) {
      const a = o.t * b * Math.PI / 30000, f = o.fuerza;
      x += Math.cos(a) * f; y += Math.sin(a) * f;
      x2 += Math.cos(2 * a) * f; y2 += Math.sin(2 * a) * f;
      x3 += Math.cos(3 * a) * f; y3 += Math.sin(3 * a) * f;
    }
    if (env && env.length > 10) {
      for (let i = 2; i < env.length; i++) {
        const d = env[i] - env[i - 1];
        if (d < .25) continue;
        const t = i * eMs, a = t * b * Math.PI / 30000, f = d;
        x += Math.cos(a) * f * .4; y += Math.sin(a) * f * .4;
      }
    }
    const s = Math.hypot(x, y) + .7 * Math.hypot(x2, y2) + .35 * Math.hypot(x3, y3);
    if (s > best) { best = s; fino = b; }
  }
  const redondo = Math.round(fino);
  if (Math.abs(fino - redondo) < .35) return redondo;
  return +fino.toFixed(1);
}
/* cuantización: estima el desfase con media circular ponderada y descarta outliers */
function cuadrar(on, step, grid = step) {
  if (!on.length) return [];
  let x = 0, y = 0, p = 0;
  for (const o of on) {
    const a = 2 * Math.PI * (o.t % step) / step;
    const f = Math.max(.15, o.fuerza);
    x += Math.cos(a) * f;
    y += Math.sin(a) * f;
    p += f;
  }
  let off = 0;
  if (p > 0 && Math.hypot(x, y) >= .3 * p) {
    off = Math.atan2(y, x) / (2 * Math.PI) * step;
    if (off < 0) off += step;
    if (off > step / 2) off -= step;
  }
  if (Math.abs(off) < 8) off = 0;
  const m = new Map();
  const tol = Math.max(grid * .38, step * .18);
  for (const o of on) {
    const g = Math.max(0, off + Math.round((o.t - off) / grid) * grid);
    if (Math.abs(g - o.t) > tol) continue;
    const q = m.get(g);
    if (!q || o.fuerza > q.fuerza) m.set(g, { ...o, t: g });
  }
  return [...m.values()].sort((a, b) => a.t - b.t);
}
function escoger(todos, hueco, max) {
  const out = [];
  for (const o of [...todos].sort((a, b) => b.fuerza - a.fuerza)) {
    if (out.length >= max) break;
    if (out.every(q => Math.abs(q.t - o.t) >= hueco)) out.push(o);
  }
  return out.sort((a, b) => a.t - b.t);
}
/* mezcla: niveles bien distintos entre sí */
const
  NIVELES = [
    { lado: 1, rep: 1, dob: 0, mismo: 0, est: ['alterna'] },
    { lado: 2, rep: 1, dob: .05, mismo: 0, est: ['alterna', 'tono'] },
    { lado: 2, rep: 2, dob: .12, mismo: .12, est: ['alterna', 'tono', 'escalera'] },
    { lado: 3, rep: 2, dob: .22, mismo: .35, est: ['tono', 'escalera', 'zigzag', 'repite'] },
    { lado: 4, rep: 3, dob: .35, mismo: .7, est: ['escalera', 'zigzag', 'repite', 'trino', 'tono'] }];
function patron(on, nivel, base_, step, largas = 1) {
  const
    N = NIVELES[Math.max(0, Math.min(4, nivel))],
    az = n => Math.random() * n | 0,
    lado = d => d >> 1,
    out = [],
    aire = Math.max(140, step * (nivel >= 4 ? .9 : nivel >= 3 ? 1.3 : 1.9)),
    dobles = new Set(on.map((o, i) => i).filter(i => (!i || on[i].t - on[i - 1].t >= aire) && (i === on.length - 1 || on[i + 1].t - on[i].t >= aire)).sort((a, b) => on[b].fuerza - on[a].fuerza).slice(0, Math.round(on.length * N.dob)));
  let est = '', k = 0, ini = 0, dir = 1, ult = -1, rep = 0, seg = 0, cuenta = .5, ladoDoble = -1, tono = 0, rec = [];
  on.forEach((o, i) => {
    const antes = i ? o.t - on[i - 1].t : 1e9, sig = (on[i + 1]?.t ?? 1e12) - o.t;
    if (!i || antes > step * 4 || k >= 8) {
      const op = N.est.filter(e => e !== est);
      est = (op.length ? op : N.est)[az(op.length || N.est.length)];
      k = 0;
      ini = az(4);
      dir = az(2) ? 1 : -1;
    }
    const rapido = antes < step * 1.4, maxL = rapido && nivel < 2 ? 1 : N.lado;
    const
      quiere = est === 'alterna' ? (ult < 0 ? ini : (lado(ult) ? 0 : 2) + az(2)) : est === 'escalera' ? (ini + dir * k + 16) % 4 : est === 'zigzag' ? [0, 2, 1, 3][(ini + dir * k + 16) % 4] : est === 'repite' ? [ini, 3 - ini][(k >> 1) % 2] : est === 'trino' ? [ini, (ini + 2) % 4][k % 2] : ult < 0 ? ini : Math.max(0, Math.min(3, ult + (Math.sign(o.tono - tono) || dir)));
    let d = 0, mejor = 1e9;
    for (let c = 0; c < 4; c++) {
      if (c === ult && (rep >= N.rep || rapido && nivel < 2)) continue;
      if (ult >= 0 && lado(c) === lado(ult) && seg >= maxL) continue;
      const p = (c !== quiere) + rec.filter(x => x === c).length * .3 + (rec.filter(x => lado(x) === lado(c)).length >= 7 ? 2 : 0) + Math.random() * .35;
      if (p < mejor) { mejor = p; d = c; }
    }
    let otra = null;
    if (dobles.has(i)) {
      cuenta += N.mismo;
      if (cuenta >= 1) {
        cuenta--;
        if (lado(d) === ladoDoble) d = 3 - d;
        ladoDoble = lado(d);
        otra = d ^ 1;
      } else otra = (lado(d) ? 0 : 2) + az(2);
    }
    const n = { t: +o.t.toFixed(3), d: base_ + d };
    const cola = Math.floor(Math.min(o.dur, sig - step * 2) / step) * step;
    if (largas && o.dur > step * (largas > 1 ? 2 : 4) && cola >= step * (largas > 1 ? 1 : 2)) n.l = +cola.toFixed(3);
    out.push(n);
    if (otra !== null) out.push({ ...n, d: base_ + otra });
    rep = d === ult ? rep + 1 : 1;
    seg = otra !== null ? (lado(otra) === lado(d) ? N.lado : 0) : ult >= 0 && lado(d) === lado(ult) ? seg + 1 : 1;
    ult = d;
    tono = o.tono;
    k++;
    rec.push(d);
    if (otra !== null) rec.push(otra);
    rec = rec.slice(-10);
  });
  return out;
}
function repetir(notas, step) {
  const vistos = new Map(), compas = step * 16, grupos = {};
  for (const n of notas) (grupos[Math.floor(n.t / compas + .01)] ||= []).push(n);
  for (const k in grupos) {
    const g = grupos[k], firma = g.map(n => Math.round((n.t - k * compas) / step)).join(), v = vistos.get(firma);
    if (v && g.length > 2) g.forEach((n, i) => { if (v[i] !== undefined) n.d = v[i]; });
    else vistos.set(firma, g.map(n => n.d));
  }
  return notas;
}
const HUECO_DIF = { easy: 320, normal: 220, hard: 140, erect: 105, nightmare: 80 };
const DENS_DIF = { easy: .65, normal: .9, hard: 1.05, erect: 1.2, nightmare: 1.35 };
/* ---------- el bot ---------- */
const
  CARA = `<svg viewBox="0 0 160 130" aria-hidden="true"><path d="M80 34V14" stroke="#7b2ff7" stroke-width="6"/><path d="M80 2l13 15H67z" fill="#ffd23f"/><rect x="30" y="30" width="100" height="94" rx="30" fill="#7b2ff7"/><rect x="42" y="44" width="76" height="64" rx="18" fill="#120c20"/><rect x="12" y="60" width="22" height="38" rx="10" fill="#c24b99"/><rect x="126" y="60" width="22" height="38" rx="10" fill="#00ffff"/><g class="ojos" fill="#00ffff"><circle cx="64" cy="66" r="8"/><circle cx="96" cy="66" r="8"/></g><g class="boca"><rect x="57" y="84" width="8" height="14" fill="#c24b99"/><rect x="70" y="84" width="8" height="14" fill="#00ffff"/><rect x="83" y="84" width="8" height="14" fill="#12fa05"/><rect x="96" y="84" width="8" height="14" fill="#f9393f"/></g></svg>`;
const
  CANT = [['Pocas', .28, 3.6], ['Normal', .55, 1.9], ['Muchas', .85, .95], ['Muchísimas', 1.05, .8]],
  VELS = { easy: 1.25, normal: 1.55, hard: 1.95, erect: 2.35, nightmare: 2.7 },
  MEZCLA = [
    ['Suave', 'Alterna lados, sin dobles'],
    ['Normal', 'Algunos dobles, un dedo por lado'],
    ['Enredada', 'Escaleras y dobles'],
    ['Extrema', 'Más dobles del mismo lado'],
    ['Imposible', 'Todo denso']
  ];
function autoMenu() {
  stop();
  const op = { dens: 1, largas: 1, sens: .45, who: 0, a: 0, b: Math.ceil(len / 1000), modo: '1', dif: source(), cant: 1, nivel: 1 };
  full(NOMBRE, (box, close) => {
    box.classList.add('bot');
    const cara = el(box, 'div', null, 'bot-flota');
    cara.innerHTML = CARA;
    const dice = el(box, 'p', null, 'bot-dice'), zona = el(box, 'div', null, 'bot-zona');
    dice.setAttribute('aria-live', 'polite');
    const decir = t => {
      dice.textContent = t;
      zona.textContent = '';
      cara.classList.remove('pensando');
    };
    const opcion = (t, nota, fn) => {
      const b = btn(zona, '', fn, 'bot-op');
      el(b, 'b', t);
      el(b, 'small', nota);
    };
    let original = null;
    const guardarOriginal = () => { original = JSON.parse(JSON.stringify(list())); };
    const restaurarOriginal = () => {
      if (!original) return;
      const L = list();
      L.length = 0;
      for (const o of original) L.push({ ...o });
      fit();
      save();
      showLen();
    };
    if (!aud.voices && !aud.foe && !aud.inst?.name?.startsWith('junto ')) {
      decir(`Hola, soy ${NOMBRE}. Primero carga las voces para poder escucharlas.`);
      btn(zona, '🎵 Cargar audio', () => $('aud').onclick(), 'main');
      btn(zona, 'Cerrar', close);
      return;
    }
    const fuente = () => (op.who && aud.foe ? aud.foe : aud.voices || aud.foe || aud.inst).buf;
    /* una sola pantalla con las preguntas clave */
    const pantalla = () => {
      decir(`Hola, soy ${NOMBRE}. Elige dificultad, cantidad y mezcla. Luego verás una vista previa antes de tocar tu chart.`);
      el(zona, 'div', 'Dificultad');
      DIFS.forEach(d => {
        const b = btn(zona, ES[d] + ' · caída ' + (speeds[d] === 1.6 ? VELS[d] : speeds[d]), () => {
          op.dif = d;
          $('dif').value = d;
          $('dif').dispatchEvent(new Event('change'));
          [...zona.querySelectorAll('button')].forEach(x => {
            if (x.dataset.dif) x.classList.toggle('main', x.dataset.dif === d);
          });
        }, op.dif === d ? 'main' : '');
        b.dataset.dif = d;
      });
      el(zona, 'div', '¿Cuántas flechas?');
      CANT.forEach(([t], i) => {
        const b = btn(zona, t + ' ' + '▲'.repeat(i + 1), () => {
          op.cant = i;
          [...zona.querySelectorAll('button')].forEach(x => {
            if (x.dataset.cant != null) x.classList.toggle('main', +x.dataset.cant === i);
          });
        }, op.cant === i ? 'main' : '');
        b.dataset.cant = i;
      });
      el(zona, 'div', '¿Qué tan enredada?');
      MEZCLA.forEach(([t, n], i) => {
        const b = btn(zona, '', () => {
          op.nivel = i;
          [...zona.querySelectorAll('button')].forEach(x => {
            if (x.dataset.nivel != null) x.classList.toggle('main', +x.dataset.nivel === i);
          });
        }, 'bot-op' + (op.nivel === i ? ' main' : ''));
        b.dataset.nivel = i;
        el(b, 'b', t);
        el(b, 'small', n);
      });
      const mas = el(zona, 'details');
      el(mas, 'summary', 'Más opciones');
      const
        who = sel_(mas, '¿Para quién?', [['0', 'Jugador'], ['4', 'Enemigo']], String(op.who)),
        a = inp_(mas, 'Desde el segundo', 'number', op.a),
        b = inp_(mas, 'Hasta el segundo', 'number', op.b),
        modo = sel_(mas, 'Si ya hay flechas', [['1', 'Reemplazarlas'], ['0', 'Dejarlas y agregar']], op.modo),
        dens = sel_(mas, 'Densidad', [['.7', 'Menos'], ['1', 'Normal'], ['1.3', 'Más']], String(op.dens).replace('0.', '.')),
        largas = sel_(mas, 'Notas largas', [['0', 'Ninguna'], ['1', 'Normales'], ['2', 'Muchas']], String(op.largas)),
        sens = sel_(mas, 'Sensibilidad del oído', [['.8', 'Baja (solo golpes fuertes)'], ['.45', 'Media'], ['.25', 'Alta']], String(op.sens).replace('0.', '.'));
      mas.onchange = () => Object.assign(op, {
        dens: +dens.value, largas: +largas.value, sens: +sens.value,
        who: +who.value, a: +a.value, b: +b.value, modo: modo.value
      });
      el(zona, 'small', '⚠ El charteo automático puede fallar. Siempre verás una vista previa antes de cambiar nada.');
      btn(zona, '▶ Escuchar y previsualizar', () => {
        op.b = Math.max(+b.value || op.b, Math.ceil(len / 1000));
        Object.assign(op, {
          dens: +dens.value, largas: +largas.value, sens: +sens.value,
          who: +who.value, a: +a.value, b: +b.value, modo: modo.value
        });
        armar();
      }, 'main');
      btn(zona, 'Cerrar', close);
    };
    const armar = async () => {
      decir('Cargando… estoy escuchando la canción.');
      cara.classList.add('pensando');
      const barra = el(zona, 'progress');
      barra.max = 1; barra.value = 0;
      let vivo = true;
      btn(zona, 'Cancelar', () => { vivo = false; pantalla(); });
      const buf = fuente();
      if (!buf) {
        decir('No hay audio cargado para ese lado.');
        btn(zona, 'Volver', pantalla);
        return;
      }
      const q = analizar(buf), reloj = setInterval(() => { barra.value = q.r ? 1 : (q.p || 0); }, 120);
      try {
        const [r] = await Promise.all([q.promesa, new Promise(ok => setTimeout(ok, 600))]);
        if (!vivo || !box.isConnected) return;
        const
          tempo = op.who ? bpmFoe() : bpm(),
          step = 15000 / tempo,
          densBase = (DENS_DIF[op.dif] || 1) * op.dens,
          otro = aud.voices && aud.foe ? [] : list().filter(x => !x.k && x.d >= 4 - op.who && x.d < 8 - op.who),
          todos = cuadrar(ataques(r, op.sens, 55), step, op.cant < 2 ? step * 2 : step)
            .filter(o => o.t >= op.a * 1000 && o.t <= op.b * 1000 && !otro.some(x => o.t > x.t - step * 2 && o.t < x.t + (x.l || 0) + step * 2)),
          [, frac, h] = CANT[op.cant],
          minimo = HUECO_DIF[op.dif] || 140,
          candidatos = escoger(todos, Math.max(minimo, step * h / densBase), 1e9),
          on = escoger(candidatos, Math.max(minimo, step * h / densBase), Math.round(candidatos.length * Math.min(1, frac * densBase)));
        if (!on.length) {
          decir('No encontré golpes claros en ese tramo. Prueba más sensibilidad o otro rango.');
          btn(zona, 'Volver', pantalla);
          return;
        }
        const foco = aud.voices && aud.foe ? [] : events.filter(x => x.e === 'FocusCamera').sort((a, b) => a.t - b.t);
        const suyas = on.filter(o => {
          let f = null;
          for (let i = foco.length - 1; i >= 0; i--) if (foco[i].t <= o.t + 60) { f = foco[i]; break; }
          return !f || +(f.v?.char ?? f.v) === (op.who ? 1 : 0);
        });
        const notas = repetir(patron(suyas, op.nivel, op.who, step, op.largas), step);
        const aplicar = () => {
          if (speeds[op.dif] === 1.6) speeds[op.dif] = VELS[op.dif];
          $('dif').value = op.dif;
          $('dif').dispatchEvent(new Event('change'));
          guardarOriginal();
          if (window.Hist?.chart?.anota) window.Hist.chart.anota();
          snapshot();
          const L = list();
          if (op.modo === '1') {
            for (let i = L.length - 1; i >= 0; i--) {
              const x = L[i];
              if (x.d >= op.who && x.d < op.who + 4 && !x.k && x.t >= op.a * 1000 && x.t <= op.b * 1000) L.splice(i, 1);
            }
          }
          let n = 0, izq = 0;
          for (const o of notas) {
            if (!L.some(x => x.d === o.d && Math.abs(x.t - o.t) < 50)) {
              L.push(o);
              n++;
              if (o.d % 4 < 2) izq++;
            }
          }
          L.sort((a, b) => a.t - b.t);
          fit();
          save();
          showLen();
          const pct = Math.round(izq / Math.max(1, n) * 100);
          decir(`¡Listo! Puse ${n} flechas: ${pct}% izquierda, ${100 - pct}% derecha.`);
          el(zona, 'p', '⚠ Revisa el charteo: puede haber desincronización. Usa Deshacer para volver al chart anterior.').setAttribute('role', 'alert');
          btn(zona, '▶ Probar', () => { close(); $('test').onclick(); }, 'main');
          btn(zona, '↩ Deshacer (chart original)', () => {
            restaurarOriginal();
            decir('Listo: recuperé el chart de antes de aplicar el bot.');
            btn(zona, 'Volver al menú', pantalla);
            btn(zona, 'Cerrar', close);
          });
          btn(zona, '🔁 Otra mezcla', () => { restaurarOriginal(); armar(); });
          const alt = detectarBpm(r);
          if (!op.who && Math.abs(alt - tempo) > 1.2) {
            btn(zona, `Parece ir a ${alt} BPM. Usarlo y rehacer`, () => {
              restaurarOriginal();
              $('bpm').value = alt;
              save();
              armar();
            });
          }
          btn(zona, 'Listo', close);
        };
        /* vista previa obligatoria: el chart no cambia hasta Aplicar */
        decir(`Vista previa: ${notas.length} flechas, ${notas.filter(x => x.l).length} largas. Tu chart todavía no cambió.`);
        const cv = el(zona, 'canvas'), x = cv.getContext('2d'), ini = op.a * 1000, dur = Math.max(1, op.b * 1000 - ini);
        cv.width = 600; cv.height = 96; cv.style.width = '100%';
        cv.style.background = '#1a1228';
        cv.style.borderRadius = '8px';
        cv.setAttribute('aria-label', 'Vista previa del chart: el tiempo va de izquierda a derecha');
        for (const o of notas) {
          x.fillStyle = ['#c24b99', '#00ffff', '#12fa05', '#f9393f'][o.d % 4];
          x.fillRect((o.t - ini) / dur * 600, (o.d % 4) * 24 + 4, Math.max(2, (o.l || 0) / dur * 600), 16);
        }
        btn(zona, '✔ Aplicar al chart', aplicar, 'main');
        btn(zona, '🔁 Otra mezcla', armar);
        btn(zona, 'Descartar', pantalla);
      } catch (e) {
        decir('No pude leer ese audio. Cárgalo otra vez.');
        btn(zona, 'Volver', pantalla);
      } finally {
        clearInterval(reloj);
      }
    };
    pantalla();
    setTimeout(() => {
      if (box.isConnected) {
        try { const buf = fuente(); if (buf) analizar(buf); } catch (_) {}
      }
    }, 150);
  });
}
