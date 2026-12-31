/* ---------- importar un mod/chart (.zip): chart, metadata, BPM, notas especiales y scripts ---------- */
async function leerZip(f) {
  const b = new Uint8Array(await f.arrayBuffer()), v = new DataView(b.buffer), out = {};
  let i = b.length - 22;
  while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw Error('No es un .zip válido');
  let p = v.getUint32(i + 16, true);
  for (let n = v.getUint16(i + 10, true); n > 0; n--) {
    const
      met = v.getUint16(p + 10, true),
      tam = v.getUint32(p + 20, true),
      ln = v.getUint16(p + 28, true),
      lh = v.getUint32(p + 42, true),
      nom = new TextDecoder().decode(b.subarray(p + 46, p + 46 + ln)),
      ini = lh + 30 + v.getUint16(lh + 26, true) + v.getUint16(lh + 28, true),
      crudo = b.subarray(ini, ini + tam);
    out[nom] = async () => met ? new Uint8Array(await new Response(new Blob([crudo]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : crudo;
    p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}

function normalizarKind(k) {
  if (!k || k === 'normal' || k === 'default' || k === 'alt') return '';
  if (typeof esKindCanto === 'function' ? esKindCanto(k) : /^(gfsing|gf-sing|canta-|tercera:)/i.test(String(k))) return String(k);
  const s = String(k).toLowerCase();
  if (/^(instakill|kill|death|mine)$/i.test(s) || /(^|[^a-z])(insta[-_]?kill|death[-_]?note|mine)([^a-z]|$)/i.test(s)) return 'instakill';
  if (/^(hurt|damage|dano|harm)$/i.test(s) || /veneno|poison|toxin/i.test(s)) return 'hurt';
  return k;
}

function notasDesdeChart(chart) {
  const out = {};
  const raw = chart.notes || chart;
  if (Array.isArray(raw)) {
    out.normal = raw.map(n => mapNota(n)).filter(Boolean);
    return out;
  }
  for (const dif of Object.keys(raw)) {
    const arr = raw[dif];
    if (!Array.isArray(arr)) continue;
    out[dif] = arr.map(n => mapNota(n)).filter(Boolean);
  }
  return out;
}

function mapNota(n) {
  if (!n && n !== 0) return null;
  if (typeof n === 'object') {
    const t = n.t ?? n.time ?? n[0];
    const d = n.d ?? n.data ?? n.lane ?? n[1];
    const l = n.l ?? n.length ?? n[2] ?? 0;
    let k = n.k ?? n.kind ?? n.type ?? n[3] ?? '';
    k = normalizarKind(k);
    const o = { t: +t || 0, d: +d || 0, l: +l || 0 };
    if (k) o.k = k;
    return o;
  }
  return null;
}

async function importarMod(f) {
  const
    z = await leerZip(f),
    nombres = Object.keys(z),
    json = async n => JSON.parse(new TextDecoder().decode(await z[n]()));
  let n = 0, primera, scripts = 0, especiales = new Set();
  const difs = typeof DIFS !== 'undefined' ? DIFS : ['easy', 'normal', 'hard', 'erect', 'nightmare'];
  for (const ruta of nombres) {
    const m = ruta.match(/^(.*?)data\/songs\/([^/]+)\/\2-chart\.json$/i)
      || ruta.match(/^(.*?)data\/songs\/([^/]+)\/chart\.json$/i);
    if (!m) continue;
    const
      [, raiz, song] = m,
      chart = await json(ruta),
      mr = `${raiz}data/songs/${song}/${song}-metadata.json`,
      mr2 = `${raiz}data/songs/${song}/metadata.json`,
      meta = z[mr] ? await json(mr) : z[mr2] ? await json(mr2) : {};
    const id = 'c' + Date.now() + n;
    const name = meta.songName || meta.name || song;
    const sp = chart.scrollSpeed || meta.playData?.speed || {};
    const bpm = meta.timeChanges?.[0]?.bpm || meta.bpm || chart.bpm || 120;
    const notes = notasDesdeChart(chart);
    for (const dif of Object.keys(notes)) {
      for (const o of notes[dif]) {
        if (o.k === 'instakill' || o.k === 'hurt') especiales.add(o.k);
      }
    }
    const events = (chart.events || meta.events || []).map(e => ({
      t: e.t ?? e.time ?? 0,
      e: e.e || e.name || e.type,
      v: e.v || e.value || e.params || {}
    }));
    await dbPut('song-' + id, {
      name,
      notes,
      events: events.map(evDeJuego),
      bpm,
      speeds: Object.fromEntries(difs.map(k => [k, deJuego(sp[k] || sp.default || 1)]))
    });
    const dir = `${raiz}songs/${song}/`, pl = meta.playData?.characters || {};
    for (const [k, arch] of [
      ['inst', 'Inst.ogg'],
      ['voices', `Voices-${pl.player}.ogg`],
      ['foe', `Voices-${pl.opponent}.ogg`],
      ['voices', 'Voices.ogg']]) {
      if (z[dir + arch]) await dbPut(`aud-${id}-${k}`, { blob: new Blob([await z[dir + arch]()]), name: arch });
    }
    mod.songs.push({ id, name });
    primera = primera || id;
    n++;
  }
  for (const ruta of nombres) {
    if (!/\.hxc$/i.test(ruta) || /\/$/.test(ruta)) continue;
    try {
      const code = new TextDecoder().decode(await z[ruta]());
      const base = ruta.split('/').pop().replace(/\.hxc$/i, '');
      if (typeof importarScriptHxc === 'function') {
        await importarScriptHxc(ruta, code, ruta.replace(/^\/+/, ''));
      } else {
        mod.scripts = mod.scripts || [];
        mod.scripts.push({
          name: base,
          code,
          original: code,
          on: true,
          desc: typeof describirScript === 'function' ? describirScript(code) : 'Importado del mod'
        });
      }
      scripts++;
    } catch (e) { }
  }
  if (especiales.size) {
    mod.specialCfg = mod.specialCfg || {};
    for (const k of especiales) {
      mod.specialCfg[k] = mod.specialCfg[k] || { dano: k === 'hurt' ? 20 : 100, anim: 'seco', shake: false };
    }
  }
  if (!n) throw Error('El zip no tiene canciones en data/songs');
  save();
  closeModal(true);
  await openSong(primera);
  const extra = [];
  if (especiales.size) extra.push('notas ' + [...especiales].join(', ') + ' (sin textura aún)');
  if (scripts) extra.push(scripts + ' script(s)');
  say(`Importadas: ${n} canción(es).` + (extra.length ? ' También: ' + extra.join('; ') + '.' : '') + ' Personajes y escenario no se importan todavía.');
}
