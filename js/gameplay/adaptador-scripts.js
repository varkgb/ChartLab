/* ---------- Mis scripts + adaptador de variables en .hxc ---------- */
/* T20: cada script explica qué hace, se activa/edita/quita; al exportar se pregunta */
/* T21: detecta más tipos de variables, explica cada control y permite volver a originales */
/* T22: SongEvent con getEventSchema → eventos del chart con los mismos campos (int, bool, string…) */

function scriptsMenu() {
  full('Mis scripts', box => {
    const l = mod.scripts || (mod.scripts = []);
    el(box, 'div', 'Importa .hxc de V-Slice (eventos, módulos, canciones…). Si el archivo define un SongEvent con getEventSchema, aparece en Eventos del chart con esos campos. No se ejecutan aquí; se incluyen al exportar si lo confirmas.');
    fileIn(box, '📥 Importar script (.hxc)', async f => {
      if (!/\.hxc$/i.test(f.name)) throw Error('Elige un archivo .hxc');
      await importarScriptHxc(f.name, await f.text());
      scriptsMenu();
    });
    fileIn(box, '📥 Importar varios / ZIP de scripts', async files => {
      const lista = Array.isArray(files) ? files : [files];
      let n = 0;
      for (const f of lista) {
        if (/\.zip$/i.test(f.name)) { await importarScriptsZip(f); n++; }
        else if (/\.hxc$/i.test(f.name)) { await importarScriptHxc(f.name, await f.text()); n++; }
      }
      if (!n) throw Error('Elige .hxc o un .zip con scripts');
      scriptsMenu();
    }, true);
    if (!l.length) el(box, 'div', 'Aún no hay scripts. Importa un .hxc para empezar.');
    l.forEach((s, i) => {
      if (s.original == null) s.original = s.code;
      if (s.on == null) s.on = true;
      if (!s.desc) s.desc = describirScript(s.code);
      const d = el(box, 'details', null, 'mod');
      d.open = true;
      el(d, 'summary', (s.on ? '✅ ' : '⬜ ') + s.name + (s.eventName ? ' · evento: ' + s.eventName : '') + (s.kind ? ' · ' + s.kind : ''));
      el(d, 'div', s.desc || 'Script personalizado.');
      if (s.eventName) el(d, 'div', 'Campos del evento: ' + (s.schema || []).map(f => f.name + ' (' + f.type + ')').join(', ') || 'sin schema');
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
          const info = parseSongEventSchema(s.code);
          if (info) Object.assign(s, info);
          registrarEventosDeScripts();
          ajustarCancion(s);
          aplicarVel(s);
          save();
          scriptsMenu();
        });
      }
      btn(d, '🗑 Quitar script', () => {
        if (confirm('¿Quitar este script?')) {
          const era = s.eventName;
          l.splice(i, 1);
          if (era) {
            delete EV[era];
            registrarEventosDeScripts();
          }
          save();
          scriptsMenu();
        }
      });
    });
    btn(box, '✔ Listo', closeModal, 'main');
  });
}

async function importarScriptHxc(nombreArchivo, code, rutaZip) {
  const base = String(nombreArchivo).replace(/^.*\//, '').replace(/\.hxc$/i, '');
  const l = mod.scripts || (mod.scripts = []);
  const s = {
    name: base,
    code,
    original: code,
    on: true,
    desc: describirScript(code),
    path: rutaZip || null
  };
  const info = parseSongEventSchema(code);
  if (info) Object.assign(s, info);
  else {
    const k = detectarKindScript(code, rutaZip || nombreArchivo);
    if (k) s.kind = k;
  }
  const idx = l.findIndex(q => q.name === s.name && (q.eventName || '') === (s.eventName || ''));
  if (idx >= 0) l[idx] = { ...l[idx], ...s };
  else l.push(s);
  ajustarCancion(s);
  aplicarVel(s);
  registrarEventosDeScripts();
  save();
  if (s.eventName) say('Evento «' + (s.eventTitle || s.eventName) + '» listo en Eventos del chart.');
  return s;
}

async function importarScriptsZip(file) {
  const z = await leerZip(file);
  let n = 0;
  for (const ruta of Object.keys(z)) {
    if (!/\.hxc$/i.test(ruta) || /\/$/.test(ruta)) continue;
    try {
      const code = new TextDecoder().decode(await z[ruta]());
      await importarScriptHxc(ruta, code, ruta.replace(/^\/+/, ''));
      n++;
    } catch (e) { }
  }
  if (!n) throw Error('El zip no tiene archivos .hxc');
  say(n + ' script(s) importados.');
}

function detectarKindScript(code, path) {
  const p = String(path || '').toLowerCase();
  if (/\/events\//.test(p) || /extends\s+SongEvent/.test(code)) return 'event';
  if (/\/modules\//.test(p) || /extends\s+Module/.test(code)) return 'module';
  if (/\/songs\//.test(p) || /extends\s+Song\b/.test(code)) return 'song';
  if (/\/stages\//.test(p)) return 'stage';
  if (/\/characters\//.test(p)) return 'character';
  if (/\/notekinds\//.test(p)) return 'notekind';
  if (/\/notestyles\//.test(p)) return 'notestyle';
  return null;
}

/**
 * Parsea SongEvent de V-Slice:
 * - super("EventName")
 * - getTitle() return "..."
 * - getEventSchema() con name, title, type, defaultValue, step
 */
function parseSongEventSchema(code) {
  if (!code || !/extends\s+SongEvent|getEventSchema|SongEventData/.test(code)) return null;
  const nameM = code.match(/super\s*\(\s*["']([^"']+)["']\s*\)/);
  if (!nameM) return null;
  const eventName = nameM[1];
  const titleM = code.match(/getTitle\s*\(\s*\)\s*\{[^}]*?return\s*["']([^"']+)["']/s)
    || code.match(/getTitle\s*\(\s*\)\s*:\s*String\s*\{[^}]*?return\s*["']([^"']+)["']/s);
  const eventTitle = titleM ? titleM[1] : eventName;
  const schema = [];
  /* bloques { name: "...", title: "...", type: "...", defaultValue: ... } */
  const body = code.match(/getEventSchema\s*\([^)]*\)[^{]*\{([\s\S]*?)\n\s*\}/);
  const src = body ? body[1] : code;
  const objRe = /\{\s*name\s*:\s*["'](\w+)["']\s*,([\s\S]*?)\}/g;
  let m;
  while ((m = objRe.exec(src))) {
    const name = m[1], rest = m[2];
    const title = (rest.match(/title\s*:\s*["']([^"']*)["']/) || [])[1] || name;
    const typeRaw = ((rest.match(/type\s*:\s*["']([^"']+)["']/) || [])[1] || 'string').toLowerCase();
    let def = null;
    const defM = rest.match(/defaultValue\s*:\s*(true|false|-?\d+(?:\.\d+)?|["'][^"']*["'])/);
    if (defM) {
      const d = defM[1];
      if (d === 'true' || d === 'false') def = d === 'true';
      else if (d[0] === '"' || d[0] === "'") def = d.slice(1, -1);
      else def = +d;
    }
    const stepM = rest.match(/step\s*:\s*(-?\d+(?:\.\d+)?)/);
    schema.push({ name, title, type: typeRaw, defaultValue: def, step: stepM ? +stepM[1] : undefined });
  }
  return {
    eventName,
    eventTitle,
    schema,
    kind: 'event',
    desc: 'Evento de chart: ' + eventTitle + (schema.length ? ' (' + schema.map(f => f.name).join(', ') + ')' : '')
  };
}

function schemaACampos(schema) {
  return (schema || []).map(f => {
    const t = (f.type || 'string').toLowerCase();
    if (t === 'bool' || t === 'boolean') {
      const d = f.defaultValue === true || f.defaultValue === 'true' ? 'true' : 'false';
      return [f.name, f.title || f.name, 'sel', d, [['true', 'Sí'], ['false', 'No']]];
    }
    if (t === 'integer' || t === 'int' || t === 'float' || t === 'number' || /^(int|float|number)/.test(t)) {
      return [f.name, f.title || f.name, 'num', f.defaultValue != null ? f.defaultValue : 0];
    }
    if (t === 'color' || /color/i.test(t)) {
      let d = '#ffffff';
      if (typeof f.defaultValue === 'string' && f.defaultValue.startsWith('#')) d = f.defaultValue;
      return [f.name, f.title || f.name, 'color', d];
    }
    /* string y resto */
    return [f.name, f.title || f.name, 'txt', f.defaultValue != null ? String(f.defaultValue) : ''];
  });
}

/** Registra en EV / EVCATS todos los SongEvent importados */
function registrarEventosDeScripts() {
  const l = mod.scripts || [];
  const nombres = [];
  for (const s of l) {
    if (!s.eventName || s.on === false) continue;
    const campos = schemaACampos(s.schema);
    EV[s.eventName] = [
      '📜 ' + (s.eventTitle || s.eventName),
      campos.length ? campos : [['info', 'Sin campos en el schema', 'txt', '']]
    ];
    EVINFO[s.eventName] = s.desc || ('Evento de script: ' + (s.eventTitle || s.eventName));
    nombres.push(s.eventName);
  }
  EVCATS['Scripts importados'] = nombres;
  /* quitar de EV eventos de scripts que ya no existen */
  for (const k of Object.keys(EV)) {
    if (EV[k][0] && String(EV[k][0]).startsWith('📜 ') && !nombres.includes(k)) {
      /* solo borrar si no está en la lista activa */
      const aún = l.some(s => s.eventName === k && s.on !== false);
      if (!aún) {
        delete EV[k];
        delete EVINFO[k];
      }
    }
  }
}

/** Ruta de export según tipo de script V-Slice */
function rutaExportScript(s, i) {
  if (s.path && /^scripts\//i.test(s.path)) return s.path.replace(/^\/+/, '');
  if (s.kind === 'event' || s.eventName) return 'scripts/events/' + (s.eventName || slug(s.name)) + '.hxc';
  if (s.kind === 'module') return 'scripts/modules/' + slug(s.name) + '.hxc';
  if (s.kind === 'song') return 'scripts/songs/' + slug(s.name) + '.hxc';
  if (s.kind === 'stage') return 'scripts/stages/' + slug(s.name) + '.hxc';
  if (s.kind === 'character') return 'scripts/characters/' + slug(s.name) + '.hxc';
  if (s.kind === 'notekind') return 'scripts/notekinds/' + slug(s.name) + '.hxc';
  if (s.kind === 'notestyle') return 'scripts/notestyles/' + slug(s.name) + '.hxc';
  return 'scripts/' + (slug(s.name) || 'script') + '-' + (i + 1) + '.hxc';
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
  if (/extends\s+songevent/.test(c)) partes.push('evento de chart (SongEvent)');
  if (/geteventschema/.test(c)) partes.push('define campos para el editor');
  if (/onnotehit|notehit|musthit/i.test(c)) partes.push('reacciona al tocar notas');
  if (/onupdate|songposition|conductor/i.test(c)) partes.push('se actualiza cada frame');
  if (/health|vida|hptotake/i.test(c)) partes.push('modifica la vida');
  if (/scroll.?speed|speeds/i.test(c)) partes.push('cambia la velocidad de las notas');
  if (/camera|camgame|camhud/i.test(c)) partes.push('mueve la cámara');
  if (/playanimation|character/i.test(c)) partes.push('anima personajes');
  if (/sound|funkinsound|paths\.sound/i.test(c)) partes.push('reproduce sonidos');
  if (/static|vhs|glitch/i.test(c)) partes.push('efecto estático/VHS');
  if (/gremlin|modulehandler/i.test(c)) partes.push('módulo de gameplay');
  if (/module/i.test(c) && !/songevent/.test(c)) partes.push('módulo de V-Slice');
  if (!partes.length) return 'Script personalizado de V-Slice.';
  return 'Script que ' + partes.slice(0, 4).join(', ') + '.';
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

/* Al cargar mod, re-registrar eventos de scripts */
function restaurarEventosScripts() {
  try { registrarEventosDeScripts(); } catch (e) { }
}
