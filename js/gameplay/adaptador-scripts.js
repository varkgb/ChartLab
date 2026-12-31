/* ---------- Mis scripts + adaptador de variables en .hxc ---------- */
/* T20: cada script explica qué hace, se activa/edita/quita; al exportar se pregunta */
/* T21: detecta más tipos de variables, explica cada control y permite volver a originales */

function scriptsMenu() {
  full('Mis scripts', box => {
    const l = mod.scripts || (mod.scripts = []);
    el(box, 'div', 'Importa un .hxc de V-Slice. Se detectan variables para ajustarlas. No se ejecutan aquí; se incluyen al exportar el mod si lo confirmas.');
    fileIn(box, '📥 Importar script (.hxc)', async f => {
      if (!/\.hxc$/i.test(f.name)) throw Error('Elige un archivo .hxc');
      const n = f.name.replace(/\.hxc$/i, '');
      const code = await f.text();
      const s = {
        name: (prompt('Nombre del script', n) || n).trim() || n,
        code,
        original: code,
        on: true,
        desc: describirScript(code)
      };
      l.push(s);
      ajustarCancion(s);
      aplicarVel(s);
      save();
      scriptsMenu();
    });
    if (!l.length) el(box, 'div', 'Aún no hay scripts. Importa un .hxc para empezar.');
    l.forEach((s, i) => {
      if (s.original == null) s.original = s.code;
      if (s.on == null) s.on = true;
      if (!s.desc) s.desc = describirScript(s.code);
      const d = el(box, 'details', null, 'mod');
      d.open = true;
      el(d, 'summary', (s.on ? '✅ ' : '⬜ ') + s.name);
      el(d, 'div', s.desc || 'Script personalizado.');
      const filaOn = el(d, 'label');
      filaOn.style.display = 'flex';
      filaOn.style.alignItems = 'center';
      filaOn.style.gap = '8px';
      filaOn.style.minHeight = '48px';
      const chk = el(filaOn, 'input');
      chk.type = 'checkbox';
      chk.checked = !!s.on;
      chk.onchange = () => {
        s.on = chk.checked;
        save();
        scriptsMenu();
      };
      el(filaOn, 'span', s.on ? 'Incluir al exportar' : 'No se exportará');
      const nom = inp_(d, 'Nombre', 'text', s.name);
      nom.onchange = () => {
        s.name = nom.value.trim() || s.name;
        save();
        scriptsMenu();
      };
      const descI = inp_(d, 'Qué hace (breve)', 'text', s.desc || '');
      descI.onchange = () => {
        s.desc = descI.value.trim();
        save();
      };
      const hay = detectarVars(s.code);
      if (!hay.length) el(d, 'div', 'No encontré variables ajustables (var/final con valor simple).');
      else el(d, 'div', 'Ajustes detectados:');
      for (const m of hay) pintarControl(d, s, m);
      if (s.code !== s.original) {
        btn(d, '↩ Valores originales', () => {
          if (!confirm('¿Volver a los valores del archivo importado?')) return;
          s.code = s.original;
          s.desc = describirScript(s.code);
          ajustarCancion(s);
          aplicarVel(s);
          save();
          scriptsMenu();
        });
      }
      btn(d, '🗑 Quitar script', () => {
        if (confirm('¿Quitar este script?')) {
          l.splice(i, 1);
          save();
          scriptsMenu();
        }
      });
    });
    btn(box, '✔ Listo', closeModal, 'main');
  });
}

/** Detecta var/final con literales: bool, número, hex, string, arrays simples */
function detectarVars(code) {
  const re = /\b(?:var|final)\s+(\w+)(?:\s*:\s*[\w.<>]+)?\s*=\s*(true|false|0x[0-9a-fA-F]+|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|"[^"\\\n]*"|'[^'\\\n]*'|\[[^\]]{0,80}\])\s*;/dg;
  return [...code.matchAll(re)];
}

function pintarControl(box, s, m) {
  const nombre = m[1], v = m[2];
  const fila = el(box, 'label');
  fila.style.display = 'block';
  fila.style.marginTop = '6px';
  const t = el(fila, 'span');
  const c = el(fila, 'input');
  const ayuda = explicarVar(nombre, v);
  t.textContent = ayuda.titulo;
  if (ayuda.hint) {
    const h = el(fila, 'div');
    h.style.fontSize = '12px';
    h.style.opacity = '.85';
    h.textContent = ayuda.hint;
  }
  const poner = x => {
    const [a, b] = m.indices[2];
    s.code = s.code.slice(0, a) + x + s.code.slice(b);
    ajustarCancion(s);
    aplicarVel(s);
    save();
    scriptsMenu();
  };
  if (v === 'true' || v === 'false') {
    c.type = 'checkbox';
    c.checked = v === 'true';
    c.style.width = '28px';
    c.style.height = '28px';
    c.onchange = () => poner(String(c.checked));
  } else if ((v[0] === '"' || v[0] === "'") && /song/i.test(nombre)) {
    c.remove();
    t.textContent = 'Canción donde actúa';
    const o = sel_(fila, '', mod.songs.map(q => [slug(q.name), q.name]), v.slice(1, -1));
    o.onchange = () => poner('"' + o.value + '"');
  } else if (v[0] === '"' || v[0] === "'") {
    c.type = 'text';
    c.value = v.slice(1, -1);
    c.style.minHeight = '48px';
    c.onchange = () => poner('"' + c.value.replace(/["\\]/g, '') + '"');
  } else if (/^0x/i.test(v)) {
    c.type = 'color';
    c.value = '#' + v.replace(/^0x/i, '').slice(-6).padStart(6, '0');
    c.style.minHeight = '48px';
    c.onchange = () => {
      const hex = c.value.slice(1).toUpperCase();
      poner(v.length > 8 ? v.slice(0, -6) + hex : '0x' + hex);
    };
  } else if (v[0] === '[') {
    c.type = 'text';
    c.value = v;
    c.style.minHeight = '48px';
    c.onchange = () => {
      let x = c.value.trim();
      if (!x.startsWith('[')) x = '[' + x;
      if (!x.endsWith(']')) x += ']';
      poner(x);
    };
  } else {
    const n = +v, dec = /[.]/.test(v) || /e/i.test(v);
    c.type = 'range';
    const span = Math.max(Math.abs(n) * 3, 10);
    c.min = Math.min(0, n - span);
    c.max = Math.max(n + span, 10);
    c.step = dec ? 0.05 : 1;
    c.value = n;
    c.style.width = '100%';
    c.style.minHeight = '48px';
    t.textContent = `${ayuda.titulo}: ${v}`;
    c.oninput = () => { t.textContent = `${ayuda.titulo}: ${c.value}`; };
    c.onchange = () => poner(dec && !String(c.value).includes('.') ? c.value + '.0' : c.value);
  }
}

function explicarVar(nombre, valor) {
  const n = nombre.toLowerCase();
  if (/song|cancion|track/i.test(n)) return { titulo: 'Canción', hint: 'En qué canción actúa este script.' };
  if (/speed|scroll|vel/i.test(n)) return { titulo: 'Velocidad', hint: 'Velocidad de caída de las notas.' };
  if (/health|vida|hp|damage|dano|dmg/i.test(n)) return { titulo: 'Vida / daño', hint: 'Cantidad de vida o daño.' };
  if (/bpm|tempo/i.test(n)) return { titulo: 'BPM', hint: 'Ritmo de la canción.' };
  if (/offset|desfase|delay/i.test(n)) return { titulo: 'Desfase', hint: 'Ajuste de tiempo en milisegundos o segundos.' };
  if (/color|tint|colour/i.test(n) || /^0x/i.test(valor)) return { titulo: 'Color', hint: 'Color en hexadecimal.' };
  if (valor === 'true' || valor === 'false') return { titulo: nombre, hint: 'Activar o desactivar.' };
  if (/opacity|alpha|transpar/i.test(n)) return { titulo: 'Opacidad', hint: 'De 0 (invisible) a 1 (opaco).' };
  if (/scale|zoom|size|tam/i.test(n)) return { titulo: 'Escala / tamaño', hint: 'Tamaño relativo.' };
  if (/\bx\b|posx|left/i.test(n)) return { titulo: 'Posición X', hint: 'Horizontal.' };
  if (/\by\b|posy|top/i.test(n)) return { titulo: 'Posición Y', hint: 'Vertical.' };
  if (valor[0] === '[') return { titulo: nombre, hint: 'Lista de valores (array).' };
  return { titulo: nombre, hint: null };
}

function describirScript(code) {
  const c = code.toLowerCase();
  const partes = [];
  if (/onnotehit|notehit|musthit/i.test(c)) partes.push('reacciona al tocar notas');
  if (/onupdate|songposition|conductor/i.test(c)) partes.push('se actualiza cada frame');
  if (/health|vida/i.test(c)) partes.push('modifica la vida');
  if (/scroll.?speed|speeds/i.test(c)) partes.push('cambia la velocidad de las notas');
  if (/camera|camgame|camhud/i.test(c)) partes.push('mueve la cámara');
  if (/playanimation|character/i.test(c)) partes.push('anima personajes');
  if (/sound|funkinsound|paths\.sound/i.test(c)) partes.push('reproduce sonidos');
  if (/module/i.test(c)) partes.push('módulo de V-Slice');
  if (!partes.length) return 'Script personalizado de V-Slice.';
  return 'Script que ' + partes.slice(0, 3).join(', ') + '.';
}

function ajustarCancion(s) {
  s.code = s.code.replace(
    /(\b(?:var|final)\s+\w*song\w*(?:\s*:\s*[\w.<>]+)?\s*=\s*)("([^"\\\n]*)"|'([^'\\\n]*)')/i,
    (m, a, full, dq, sq) => {
      const v = dq != null ? dq : sq;
      return mod.songs.some(q => slug(q.name) === v) ? m : `${a}"${slug(songName())}"`;
    }
  );
}

/* un script de velocidad también cambia la velocidad en la app y en el chart */
function aplicarVel(s) {
  if (s && s.on === false) return;
  if (!s || !/scroll.?speed/i.test(s.code)) return;
  const v = [...s.code.matchAll(/\b(?:var|final)\s+(\w+)(?:\s*:\s*[\w.<>]+)?\s*=\s*("[^"\n]*"|'[^'\n]*'|[\d.]+)\s*;/g)].map(m => [m[1].toLowerCase(), m[2]]);
  const de = n => v.find(q => q[0].includes(n))?.[1];
  const idRaw = de('song');
  const id = idRaw && (idRaw[0] === '"' || idRaw[0] === "'") ? idRaw.slice(1, -1) : null;
  if (id && id !== slug(songName())) return;
  for (const k of DIFS) {
    const x = +(de(k) ?? de('default'));
    if (x > 0) speeds[k] = x;
  }
  $('spd').value = speeds[$('dif').value];
  dirty = true;
}

/** Solo scripts activos se exportan */
function scriptsActivos() {
  return (mod.scripts || []).filter(s => s.on !== false);
}
