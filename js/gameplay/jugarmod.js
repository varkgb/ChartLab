/* Parte 4: crea un mod aparte con las canciones de un zip de V-Slice, para jugarlo */
function importarParaJugar(archivo, extra) {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = '.zip'; i.dataset.sinlib = 1;
  const importar = async f => {
    if (!f) return;
    const paso = document.createElement('div');
    try {
      say('Leyendo el mod…');
      const z = await leerZip(f), rutas = Object.keys(z), semanas = [], datos = [], songs = [], avisos = new Set(), memo = new Map();
      paso.style.cssText = 'position:fixed;inset:auto 12px 24px;z-index:99998;padding:14px;background:#241640;color:#fff;border-radius:10px;text-align:center';
      document.body.append(paso);
      const json = async r => JSON.parse(new TextDecoder().decode(await z[r]()));
      for (const r of rutas) if (/data\/levels\/[^/]+\.json$/.test(r)) try { semanas.push(await json(r)); } catch (e) { avisos.add('Hay una semana dañada'); }
      const orden = semanas.flatMap(w => w.songs || []), pos = s => orden.indexOf(s) + 1 || 999;
      const charts = rutas.map(r => r.match(/^(.*?)data\/songs\/([^/]+)\/\2-chart\.json$/)).filter(Boolean).sort((a, b) => pos(a[2]) - pos(b[2]));
      if (!charts.length) throw Error('No encontré canciones de V-Slice (data/songs).');
      for (const [ruta, raiz, song] of charts) try {
        paso.textContent = `Importando ${songs.length + 1}/${charts.length}: ${song}…`;
        const chart = await json(ruta), mr = ruta.replace(/-chart\.json$/, '-metadata.json'), meta = z[mr] ? await json(mr) : {};
        const id = 'c' + (songs.length + 1), name = meta.songName || song, sp = chart.scrollSpeed || {};
        const dir = `${raiz}songs/${song}/`, pl = meta.playData?.characters || {};
        const voz = c => [c, c?.split('-')[0]].map(x => `Voices-${x}.ogg`).find(a => z[dir + a]);
        for (const [k, a] of [['inst', 'Inst.ogg'], ['voices', voz(pl.player) || 'Voices.ogg'], ['foe', voz(pl.opponent)]])
          if (a && z[dir + a]) datos.push([`aud-${id}-${k}`, { blob: new Blob([await z[dir + a]()]), name: a }]);
          else if (k === 'inst') avisos.add(name + ': sin Inst.ogg');
        if (meta.timeChanges?.length > 1) avisos.add('Cambios de BPM: solo se usa el primero');
        datos.push(['song-' + id, { name, notes: Object.fromEntries(DIFS.map(k => [k, chart.notes?.[k] || []])), events: (chart.events || []).map(evDeJuego), bpm: meta.timeChanges?.[0]?.bpm || 120, speeds: Object.fromEntries(DIFS.map(k => [k, deJuego(sp[k] || sp.default || 1)])) }]);
        try {
          const es = await escenaVS(z, meta, avisos, memo);
          datos.push(['scene-' + id, es]);
          if (id === 'c1') datos.push(['scene', es]);
        } catch (e) { avisos.add(name + ': no pude leer su escena'); }
        for (const k of ['ini', 'fin', 'bg']) {
          const v = rutas.find(r => r.endsWith(`videos/videos/${song}/${k}.mp4`));
          if (v) datos.push([`cine-${id}-${k}`, new File([await z[v]()], k + '.mp4', { type: 'video/mp4' })]);
        }
        songs.push({ id, name });
      } catch (e) { avisos.add(song + ': dañada, se omite'); }
      if (!songs.length) throw Error('No se pudo leer ninguna canción.');
      for (const [re, txt] of [[/\.(hxc|hx|lua)$/, 'Scripts: no se ejecutan'], [/\.webm$/, 'Videos .webm: no se importan'], [/-chart-[^/]+\.json$/, 'Variaciones de canciones: no se importan']])
        if (rutas.some(r => re.test(r))) avisos.add(txt);
      const nombre = clean(extra?.titulo || f.name.replace(/\.zip$/i, '')) || 'mod';
      if (!extra && !confirm(`Canciones listas: ${songs.length}\n${[...avisos].join('\n')}\n¿Crear "${nombre}" como mod aparte?`)) return;
      await save();
      const s = await slotInfo(), yo = s.list.find(q => q.db === s.active), db = 'charter-fnf-' + Date.now();
      if (yo) yo.name = mod.folder;
      await writeDB(db, [['mod', { folder: nombre, cur: 'c1', week: { name: semanas[0]?.name || nombre.toUpperCase(), color: '#F9CF51', title: null }, songs }], ...datos]);
      s.list.push({ db, name: extra?.titulo || nombre, mini: extra?.mini });
      if (extra) { await setSlots(s); return true; }
      sessionStorage.setItem('ml-ir', 'jugar');
      await goSlot(db, s);
    } catch (e) { alert('No se importó: ' + e.message); }
    finally { paso.remove(); }
  };
  if (archivo instanceof Blob) return importar(archivo);
  i.onchange = () => i.files[0] && importar(i.files[0]);
  i.click();
}

/* personajes y escenario de V-Slice -> escena de ModLab */
async function escenaVS(z, meta, avisos, memo) {
  const rutas = Object.keys(z);
  const texto = async r => new TextDecoder().decode(await z[r]()).replace(/^\uFEFF/, '');
  const busca = fin => rutas.find(r => ('/' + r).toLowerCase().endsWith('/' + fin.toLowerCase()));
  const base = p => 'images/' + String(p).replace(/^.*:/, '');
  const imagen = p => memo.get(p) || memo.set(p, Promise.race([leer(p), new Promise((_, no) => setTimeout(() => no(), 20000))]).catch(() => { avisos.add('No se pudo abrir la textura: ' + p); })).get(p);
  const leer = async p => {
    let r = busca(base(p) + '.png');
    if (r) return new Blob([await z[r]()], { type: 'image/png' });
    if ((r = busca(base(p) + '.astc'))) return astcToPng(new File([await z[r]()], 'a.astc'));
  };
  const xml = async p => { const r = busca(base(p) + '.xml'); return r ? texto(r) : ''; };
  const pd = meta.playData || {}, pl = pd.characters || {}, sid = pd.stage || 'mainStage';
  const rs = busca(`data/stages/${sid}.json`), st = rs ? JSON.parse(await texto(rs)) : {}, sc = st.characters || {};
  if (!rs) avisos.add('Escenario del juego base (no viene en el zip): ' + sid);
  const pos = k => sc[k]?.position || DEF[k].slice(0, 2);
  const [bx, by] = pos('bf'), [dx, dy] = pos('dad'), zm = Math.min(st.cameraZoom || 1, 900 / (Math.abs(bx - dx) || 1));
  const X = x => 640 + (x - (bx + dx) / 2) * zm, Y = y => 885 + (y - Math.max(by, dy)) * zm;
  const list = [];
  for (const [kind, cid] of [['gf', pl.girlfriend], ['dad', pl.opponent], ['bf', pl.player]]) {
    const e = blank(kind), [x, y] = pos(kind), rc = cid && busca(`data/characters/${cid}.json`);
    const c = rc ? JSON.parse(await texto(rc)) : null, [ox, oy] = c?.offsets || [0, 0];
    Object.assign(e, { x: X(x + ox), y: Y(y + oy), z: sc[kind]?.zIndex ?? DEF[kind][2], s: zm });
    if (cid) e.id = e.name = cid;
    const png = c && c.renderType !== 'animateatlas' && await imagen(c.assetPath);
    if (png) {
      Object.assign(e, { png, xml: await xml(c.assetPath), json: c, moves: {}, fmt: 'PNG', s: zm * (c.scale || 1) * (sc[kind]?.scale || 1), flip: kind === 'bf' ? !c.flipX : !!c.flipX });
      e.icon = await imagen('icons/icon-' + (c.healthIcon?.id || cid));
    } else if (cid) avisos.add(c ? 'Personaje no compatible: ' + cid : 'Personaje del juego base (no viene en el zip): ' + cid);
    list.push(e);
  }
  for (const p of st.props || []) {
    const png = await imagen(p.assetPath);
    if (!png) continue;
    const a = p.animations?.find(q => q.name === p.startingAnimation) || p.animations?.[0], [x, y] = p.position || [0, 0];
    list.push({ uid: 'p' + list.length, kind: 'prop', id: p.name, name: p.name, x: X(x), y: Y(y), z: p.zIndex || 0, s: zm * [].concat(p.scale ?? 1)[0], flip: !!p.flipX, png, xml: a ? await xml(p.assetPath) : '', json: a ? { animations: [{ ...a, name: 'idle' }] } : null, moves: {} });
  }
  return { stageId: sid, custom: !!rs, list };
}
