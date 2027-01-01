function save() {
  window.Hist?.chart.anota();
  try {
    localStorage.setItem('fnf', JSON.stringify({
      notes,
      events,
      bpm: +$('bpm').value || 120,
      bpmE: $('bpmE').value,
      bpmf: $('bpmf').value,
      speeds,
      name: $('name').value
    }));
  } catch (e) {
    if (e && (e.name === 'QuotaExceededError' || e.code === 22)) {
      say('Memoria llena en el navegador. Exporta el mod o borra datos antiguos.');
    }
  }
  const st = state();
  /* copia ligera en localStorage por si IndexedDB falla (sin audios) */
  try {
    localStorage.setItem('fnf-backup-' + (mod.cur || 'x'), JSON.stringify({
      at: Date.now(),
      name: st.name || $('name').value,
      notes: st.notes,
      events: st.events,
      bpm: st.bpm,
      speeds: st.speeds
    }));
  } catch (e) { }
  (syncName(), idb('readwrite', o => {
    o.put(mod, 'mod');
    return o.put(st, 'song-' + mod.cur);
  })).catch(err => {
    const msg = err && (err.name === 'QuotaExceededError' || /quota/i.test(String(err)))
      ? 'Sin espacio para guardar. Exporta el ZIP y libera memoria del navegador.'
      : 'Ojo: este navegador no deja guardar. Exporta tu chart antes de salir.';
    say(msg);
  });
}

async function exportSong(_, onlyFiles) {
  const { id, files } = archivosCancion();
  for (const f of files) {
    const m = /^((?:Inst|Voices).*)\.(\w+)$/.exec(f[0]);
    if (m && m[2] !== 'ogg') {
      f[1] = await aOgg(f[1]);
      f[0] = m[1] + '.ogg';
    }
  }
  if (onlyFiles) return { id, files };
  give(zip(files), id + '.fnfc', (pistas.inst ? '' : 'Falta el instrumental. ') + (scene.custom || scene.arrows ? 'Exporta también el mod completo.' : ''))
}

let modalStack = [];

function closeModal(all) {
  if (modalEl) {
    modalEl.remove();
    modalEl = null;
  }
  if (all) modalStack = [];
  dirty = true;
}

/* Un nivel atrás en la pila (misma categoría). No es deshacer global. */
function modalAtras() {
  if (modalStack.length > 1) {
    modalStack.pop();
    const prev = modalStack[modalStack.length - 1];
    modal(prev.title, prev.build, { replace: true });
  } else {
    modalStack = [];
    closeModal(true);
  }
}

function modal(title, build, opts) {
  const push = !opts?.replace && title !== 'Guardando…';
  if (modalEl) {
    modalEl.remove();
    modalEl = null;
  }
  const m = el(mode === 'h' ? $('stage') : document.body, 'div', null, 'modal'), box = el(m, 'div', null, 'box');
  modalEl = m;
  if (title !== 'Guardando…') {
    const fila = el(box, 'div', null, 'grid');
    fila.style.marginBottom = '4px';
    btn(fila, '← Atrás', modalAtras, 'atras');
    btn(fila, '🏠 Salir', () => {
      modalStack = [];
      closeModal(true);
    });
  }
  el(box, 'h3', title);
  if (push) {
    /* redibujar la misma ventana no apila copias */
    if (modalStack[modalStack.length - 1]?.title === title) modalStack[modalStack.length - 1] = { title, build };
    else modalStack.push({ title, build });
  }
  /* close = un nivel atrás (misma categoría); no vacía toda la pila */
  build(box, modalAtras);
  if (m.querySelector('input[type=file]') && mode === 'h') {
    document.body.append(m);
    document.fullscreenElement && document.exitFullscreen().catch(() => { });
    try {
      screen.orientation.unlock();
    } catch (e) { }
  }
}

async function loadScene() {
  try {
    const s = await idb('readonly', o => o.get('scene'));
    if (s) {
      scene = s;
      for (const e of s.list) await prepare(e);
      await loadSkin()    
}
  } catch (e) { }
  dirty = true
}

async function songFiles(add) {
  const sid = slug(scene.stageId) || 'mi-escenario';
  if (DIFS.some(k => notes[k].length)) {
    const song = await exportSong(DIFS, true), id = song.id;
    for (const [n, d] of song.files) if (n !== 'manifest.json') add((/\.(ogg|mp3)$/i.test(n) ? 'songs/' : 'data/songs/') + id + '/' + n, d)
  }
  if (scene.arrows) {
    const A = scene.arrows, dir = 'noteskins/' + A.id + '/', assets = {};
    for (const [k, key, file] of [['note', 'note', 'notes'], ['strum', 'noteStrumline', 'strumline'], ['hold', 'holdNote', 'holdNotes']]) {
      if (!A[k]) continue;
      const data = {};
      if (k === 'note') skin.note.d.forEach((q, i) => {
        if (q) data[DN[i]] = { prefix: px0(q) }      
});
      if (k === 'strum') skin.strum.d.forEach((q, i) => {
        for (const st_ of ['Static', 'Press', 'Confirm']) {
          const a = q[st_];
          if (a) data[DN[i] + st_] = { prefix: px0(a) }        
}
        if (q.Confirm) data[DN[i] + 'ConfirmHold'] = { prefix: px0(q.Confirm) }
      });
      assets[key] = { assetPath: 'shared:' + dir + file, scale: 1, data };
      add('shared/images/' + dir + file + '.png', await pngBytes(A[k].png));
      if (A[k].xml) add('shared/images/' + dir + file + '.xml', enc(A[k].xml))
    }
    for (const [k, key] of [['note', 'note'], ['strum', 'noteStrumline']]) {
      const j = A.aj?.[k];
      if (j && assets[key]) Object.assign(assets[key], { scale: +((assets[key].scale || 1) * j.s).toFixed(3), offsets: [Math.round(j.x * 1.57), Math.round(j.y * 1.57)] });
    }
    add('data/notestyles/' + A.id + '.json', enc({ version: '1.1.0', name: A.id, author: 'Yo', fallback: 'funkin', assets: await hudAssets(add, assets) }))
  }
  const r = v => Math.round(v * 100) / 100, props = [], chars = {}, used = new Set();
  for (const e of scene.list) {
    if (isChar(e)) {
      chars[e.kind === 'extra' ? e.uid : e.kind] = {
        zIndex: e.z,
        position: [r(e.x), r(e.y)],
        scale: e.png ? 1 : e.s,
        cameraOffsets: e.camOff || CAM_DEF[e.kind]      
};
      if (e.icon) add('images/icons/icon-' + e.id + '.png', await pngBytes(e.icon));
      /* Freeplay: freeAnim > free importado > fallback icon vida (solo dad, si no hay import) */
      if (e.freeAnim) {
        const A = await escalarFree(e);
        add('images/freeplay/icons/' + e.id + 'pixel.png', A.png);
        add('images/freeplay/icons/' + e.id + 'pixel.xml', enc(A.xml.replace('sheet.png', e.id + 'pixel.png')));
      } else if (e.free) {
        add('images/freeplay/icons/' + e.id + 'pixel.png', await pngBytes(await cvBlob(await lienzoFree(e, e.freeAdj || { s: 1, x: 0, y: 0 }))));
      } else if (e.icon && e.kind === 'dad') {
        add('images/freeplay/icons/' + e.id + 'pixel.png', await pngBytes(await cvBlob(await lienzoFree(e, e.freeAdj || { s: 1, x: 0, y: 0 }))));
      }
      if (!e.png) continue;
      const m = media.get(e.uid), path = 'characters/' + e.id;
      let
        anims = m.anims.map(a => ({ ...a.json, name: a.name, prefix: a.json ? a.prefix : exactPrefix(a), offsets: a.offsets })),
        xml = e.xml;
      const
        moved = e.moves && Object.keys(e.moves).length,
        whole_ = (sheet, name, img) => `<?xml version="1.0" encoding="utf-8"?>\n<TextureAtlas imagePath="${sheet}.png"><SubTexture name="${esc(name)}0000" x="0" y="0" width="${img.width}" height="${img.height}"/></TextureAtlas>`;
      if (moved) {
        anims = m.anims.map(a => ({
          ...a.json,
          name: a.name,
          prefix: a.json ? a.prefix : exactPrefix(a),
          offsets: a.offsets,
          ...(a.own ? { assetPath: path + '-' + a.name } : {})        
}));
        for (const a of m.anims) if (a.own) {
          const v = e.moves[a.name];
          add('shared/images/' + path + '-' + a.name + '.png', await pngBytes(v.png));
          add('shared/images/' + path + '-' + a.name + '.xml', enc(v.xml || whole_(e.id + '-' + a.name, e.id + ' ' + a.name, a.img)))
        }
        if (!xml) xml = whole_(e.id, e.id + ' base', m.img)
      }
      if (!anims.length) {
        xml = `<?xml version="1.0" encoding="utf-8"?>\n<TextureAtlas imagePath="${e.id}.png"><SubTexture name="${esc(e.id)} idle0000" x="0" y="0" width="${m.img.width}" height="${m.img.height}"/></TextureAtlas>`;
        anims = ['idle', ...SING].map(n => ({ name: n, prefix: e.id + ' idle', offsets: [0, 0] }))
      }
      const
        json = e.json ? { ...e.json, assetPath: path, name: e.name } : {
          version: '1.0.0',
          name: e.name,
          renderType: 'sparrow',
          assetPath: path,
          startingAnimation: 'idle',
          singTime: Math.max(4, Math.round((scene.singHoldMs || 650) / 70)),
          animations: anims        
};
      for (let d = 0; d < 4; d++) {
        const n = SING[d] + 'miss', f = animFallo(anims, d);
        if (f && !anims.some(a => a.name === n)) anims.push({ ...f, name: n })
      }
      json.animations = anims.map(a => {
        let out = { ...a };
        /* deathLoop debe repetirse en el juego (en la app ya lo hace) */
        if (/deathLoop|deathloop|^loop$/i.test(a.name) && out.looped == null) out.looped = true;
        if (['idle', 'danceLeft', 'danceRight'].includes(a.name) && (e.idleSpeed || 1) !== 1)
          out.frameRate = Math.max(1, Math.round((a.frameRate || 24) * e.idleSpeed));
        return out;
      });
      /* sin deathLoop/deathConfirm el juego base repite el sonido de Retry sin parar */
      const tiene = n => json.animations.find(a => a.name === n), caida = tiene('firstDeath');
      if (caida) for (const n of ['deathLoop', 'deathConfirm'])
        if (!tiene(n)) json.animations.push({ ...(tiene('deathLoop') || caida), name: n, looped: false });
      if (e.danceEvery) json.danceEvery = e.danceEvery;
      if (moved && m.anims.some(a => a.own)) json.renderType = 'multisparrow';
      if (e.icon) json.healthIcon = { ...json.healthIcon, id: e.id, ...(e.iconAdj && { scale: e.iconAdj.s, flipX: e.iconAdj.flip }) };
      json.scale = r(e.s);
      json.flipX = e.kind === 'bf' ? !e.flip : e.flip;
      add('data/characters/' + e.id + '.json', enc(json));
      add('shared/images/' + path + '.png', await pngBytes(e.png));
      add('shared/images/' + path + '.xml', enc(xml))
    }
    else {
      let id = e.id, i = 2;
      while (used.has(id)) id = e.id + '-' + i++;
      used.add(id);
      const path = `stages/${sid}/${id}`, m = media.get(e.uid);
      const
        p = {
          name: id,
          assetPath: path,
          position: [r(e.x), r(e.y)],
          zIndex: e.z,
          scale: [r(e.s * (e.sx || 1)), r(e.s * (e.sy || 1))],
          scroll: [1, 1],
          flipX: e.flip        
};
      add('shared/images/' + path + '.png', await pngBytes(e.png));
      if (m?.anims.length) {
        add('shared/images/' + path + '.xml', enc(e.xml));
        p.animType = 'sparrow';
        p.animations = m.anims.map(a => ({ name: a.name, prefix: a.prefix }));
        p.startingAnimation = m.anims[0].name;
        p.danceEvery = 1
      }
      props.push(p)
    }
  }
  for (const e of scene.list.filter(q => q.kind === 'extra')) {
    delete chars[e.uid];
    const m = media.get(e.uid);
    if (!e.png || !m) continue;
    const
      [w, h] = size(e),
      a = m.anims.find(q => q.name === 'idle') || m.anims.find(q => q.name === 'danceLeft') || m.anims[0];
    const
      prop = {
        name: e.id,
        assetPath: 'characters/' + e.id,
        position: [r(e.x - w * e.s / 2), r(e.y - h * e.s)],
        zIndex: e.z,
        scale: [r(e.s * (e.sx || 1)), r(e.s * (e.sy || 1))],
        scroll: [1, 1],
        flipX: e.flip      
};
    if (a) Object.assign(prop, {
      animType: 'sparrow',
      animations: [
        { name: 'idle', prefix: exactPrefix(a), offsets: a.offsets, ...((e.idleSpeed || 1) !== 1 && { frameRate: Math.max(1, Math.round((a.fps || 24) * e.idleSpeed)) }) },
        ...m.anims.filter(q => SING.includes(q.name)).map(q => ({ name: q.name, prefix: exactPrefix(q), offsets: q.offsets }))],
      startingAnimation: 'idle',
      danceEvery: e.danceEvery || 1    
});
    props.push(prop)
  }
  const extraCanta = e => DIFS.some(k => notes[k].some(o => {
    if (!o) return false;
    if (o.k === 'canta-' + e.id || o.k === 'tercera:' + e.id) return true;
    if (o.hoja && scene.carriles) {
      const L = scene.carriles.find(c => c.id === o.hoja);
      if (L?.quien === 'canta-' + e.id || L?.quien === e.id) return true;
    }
    return false;
  }));
  const singers = scene.list.filter(e => e.kind === 'extra' && e.png && extraCanta(e));
  /* Si hay extra en escena y carril, también exportar script por si las notas usan hoja */
  if (!singers.length) {
    const anyHoja = DIFS.some(k => notes[k].some(o => o.hoja));
    if (anyHoja) {
      for (const e of scene.list.filter(x => x.kind === 'extra' && x.png)) singers.push(e);
    }
  }
  if (singers.length) {
    const sn = slug(songName()) || 'cancion';
    const cls = 'Extras' + sn.replace(/[^a-zA-Z0-9]/g, '');
    add(`scripts/${sn}-extras.hxc`, enc(`import StringTools;
import funkin.modding.module.Module;
import funkin.play.PlayState;

class ${cls} extends Module {
  function new() {
    super("${sn}-extras");
  }
  override function onNoteHit(event) {
    super.onNoteHit(event);
    if (event == null || event.note == null || event.note.noteData == null) return;
    var kind:String = event.note.noteData.kind;
    if (kind == null) return;
    var dir:Int = 0;
    try { dir = event.note.noteData.data % 4; } catch (e:Dynamic) { dir = 0; }
    var anims = ["singLEFT", "singDOWN", "singUP", "singRIGHT"];
    if (StringTools.startsWith(kind, "canta-") || StringTools.startsWith(kind, "tercera:")) {
      var id:String = StringTools.startsWith(kind, "canta-") ? kind.substr(6) : kind.substr(8);
      if (id == null || id == "") return;
      try {
        var quien = PlayState.instance.currentStage.getNamedProp(id);
        if (quien != null) {
          quien.playAnimation(anims[dir], true);
          /* evita que el enemigo “cante” la misma nota del extra */
          try {
            var dad = PlayState.instance.currentStage.getDad();
            if (dad != null && dad != quien) {
              try { dad.dance(); } catch (e3:Dynamic) {
                try { dad.playAnimation("idle", false); } catch (e4:Dynamic) {}
              }
            }
          } catch (e2:Dynamic) {}
        }
      } catch (e:Dynamic) {}
      return;
    }
    if (kind == "gfsing" || kind == "gf-sing" || kind == "gf_sing") {
      try {
        var gf = PlayState.instance.currentStage.getGirlfriend();
        if (gf != null) gf.playAnimation(anims[dir], true);
      } catch (e:Dynamic) {}
    }
  }
}
`));
  }
  if (scene.custom) add(`data/stages/${sid}.json`, enc({ version: '1.0.1', name: sid, cameraZoom: 1, directory: 'shared', props, characters: chars }));
}

async function loadSkin() {
  for (const k in skin) skin[k].img.close();
  skin = {};
  const A = scene.arrows;
  if (A) try {
    for (const k of ['note', 'strum', 'hold']) if (A[k]) {
      const img = await createImageBitmap(A[k].png), fr = A[k].xml ? parseAtlas(A[k].xml) : [];
      skin[k] = { img, fr }    
}
    if (skin.note) skin.note.d = DN.map((w, i) => pick(skin.note.fr, [new RegExp('^note ?' + w + '$', 'i'), new RegExp('^' + COLN[i] + '( alone| instance.*)?$', 'i'), new RegExp(w + '(?!.*(hold|end|press|confirm|static|splash))', 'i')]));
    if (skin.strum) skin.strum.d = DN.map(w => ({
      Static: pick(skin.strum.fr, [new RegExp('static.*' + w, 'i'), new RegExp('^arrow ?(static )?' + w, 'i')]),
      Press: pick(skin.strum.fr, [new RegExp('press.*' + w, 'i'), new RegExp(w + '.*press', 'i')]),
      Confirm: pick(skin.strum.fr, [new RegExp('confirm(?!.*hold).*' + w, 'i'), new RegExp(w + '.*confirm', 'i')])    
}))
  }
    catch (e) {
      skin = {};
      say('No pude leer las texturas de flechas.')    
}
  G = null;
  dirty = true
}

async function loadSong(c, prefix) {
  notes = { ...vacias(), ...c?.notes };
  /* Migrar carril EXT antiguo → notas del rival (sin hoja) */
  try {
    for (const dif of Object.keys(notes)) {
      for (const o of (notes[dif] || [])) {
        if (o && o.hoja) {
          o.d = 4 + ((+o.d || 0) % 4);
          delete o.hoja;
          if (o.k && (String(o.k).startsWith('canta-') || String(o.k).startsWith('tercera:'))) delete o.k;
        }
      }
    }
    if (typeof scene !== 'undefined' && scene) scene.carriles = [];
  } catch (e) {}
  events = c?.events || [];
  hist = [];
  window.Hist?.chart.reinicia();
  last = null;
  cur = 0;
  $('bpm').value = c?.bpm || $('bpm').value;
  $('bpmf').value = c?.bpmf || '';
  Object.assign(speeds, { easy: 1.6, normal: 1.6, hard: 1.6, erect: 2, nightmare: 2.3 }, c?.speeds);
  $('bpmE').value = c?.bpmE || '';
  $('name').value = c?.name || mod.songs.find(q => q.id === mod.cur)?.name || $('name').value;
  $('dif').value = c?.dif || 'normal';
  $('spd').value = speeds[$('dif').value];
  for (const k in TRACK) pistas[k] = null; // suelta todo antes de decodificar
  for (const k in TRACK) {
    const q = await dbGet(prefix + k);
    if (!q) continue;
    const a = await q.blob.arrayBuffer();
    ac = ac || new AudioContext();
    const bytes = new Uint8Array(a.slice(0));
    pistas[k] = {
      buf: await decodificar(a),
      name: q.name,
      ogg: /\.ogg$/i.test(q.name) ? bytes : null,
      mp3: /\.mp3$/i.test(q.name) ? bytes : null,
      audio: bytes,
      ext: /\.ogg$/i.test(q.name) ? 'ogg' : (/\.mp3$/i.test(q.name) ? 'mp3' : 'ogg')
    }
  }
  fit();
  showLen()
}

async function restore() {
  let ok = true;
  try {
    navigator.storage?.persist?.();
    const m = await dbGet('mod');
    if (m) {
      mod = m;
      await loadSong(await dbGet('song-' + mod.cur), `aud-${mod.cur}-`)    
}
    else {
      const c = await dbGet('chart');
      if (c) {
        await loadSong(c, 'aud-');
        save();
        for (const k in TRACK) {
          const q = await dbGet('aud-' + k);
          if (q) await dbPut(`aud-${mod.cur}-${k}`, q)        
}
      }
    }
  } catch (e) {
    ok = false;
    say('No pude recuperar todo lo guardado.')  
}
  refresh();
  if (typeof restaurarEventosScripts === 'function') restaurarEventosScripts();
  return ok
}

async function openSong(id) {
  if (id === mod.cur) return;
  stop();
  save();
  await dbPut('scene-' + mod.cur, scene);
  mod.cur = id;
  const sc_ = await dbGet('scene-' + id);
  /* Canción nueva o sin escena propia: arranca limpia (no hereda personajes/escena de la anterior) */
  if (sc_) scene = sc_;
  else {
    scene = { stageId: 'mi-escenario', custom: false, list: [blank('gf'), blank('dad'), blank('bf')], carriles: [] };
    await dbPut('scene-' + id, scene);
  }
  media.clear();
  for (const k in icons) delete icons[k];
  for (const e of scene.list) await prepare(e);
  await loadSkin();
  await saveScene();
  await loadSong(await dbGet('song-' + id), `aud-${id}-`);
  save();
  refresh();
  dirty = true
}

async function saveZip() {
  if (!mod.folder) return $('mod').onclick();
  stop();
  const
    start_ = mod.cur,
    w = mod.week,
    files = new Map(),
    ids = [],
    skipped = [],
    noInst = [],
    stages = {},
    used = new Set(),
    orden = [];
  const add = (n, d) => files.set(mod.folder + '/' + n, d);
  modal('Guardando…', box => el(box, 'div', 'Juntando canciones, personajes y escenarios.'));
  picoPropios = new Set();
  try {/* la canción abierta va de última: sus cambios mandan */
    for (const q of [...mod.songs].sort((a, b) => (a.id === start_) - (b.id === start_))) {
      await openSong(q.id);
      if (!DIFS.some(k => notes[k].length)) {
        skipped.push(q.name);
        continue      
}
      const id = slug(songName()) || 'cancion';
      ids.push(id);
      orden[mod.songs.findIndex(x => x.id === q.id)] = id;
      if (!pistas.inst?.ogg && !pistas.inst?.mp3 && !pistas.inst?.audio) noInst.push(q.name);
      const old = scene.stageId, sig = JSON.stringify(scene.list.map(e => [e.id, e.x, e.y, e.s, e.z, e.flip]));
      let sid = slug(old) || 'mi-escenario';
      if (stages[sid] && stages[sid] !== sig) sid += '-' + id;
      stages[sid] = sig;
      scene.stageId = sid;
      const hadArrows = scene.arrows;
      if (mod.hud && !scene.arrows) scene.arrows = { id: (slug(mod.folder) || 'semana') + '-estilo' };
      try {
        await songFiles(add)      
} finally {
        scene.stageId = old;
        scene.arrows = hadArrows      
}
      await mecExport(add, id);
      await cineExport(add, id);
      if (typeof introAnimExport === 'function') await introAnimExport(add, id);
      drenExport(add, id);
      if (events.some(q => q.d)) add(`scripts/${id}-dificultad.hxc`, enc(difScript(id)));
      const code = eventScript(id);
      if (code) add(`scripts/${id}-eventos.hxc`, enc(code));
      /* Carril extra: las notas van al carril del enemigo; el canto del extra se hace con ChChangeChar */

      for (const k in KINDS) if (DIFS.some(d => notes[d].some(o => o.k === k))) used.add(k)
    }
    ids.sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
    await kindFiles(add, used);
    await openSong(start_);
    if (!ids.length) return modal('Falta el chart', box => {
      el(box, 'div', 'Ninguna canción tiene notas todavía.');
      btn(box, 'Volver', closeModal, 'main')    
});
    const wid = slug(mod.folder) || 'semana';
    if (picoPropios.size) add('_merge/data/players/pico.json', enc([...picoPropios].map(value => ({ op: 'add', path: '/ownedChars/-', value }))));
    if (mod.icon) add('_polymod_icon.png', await square(mod.icon, 256));
    for (const [k, , ruta] of SONIDOS) {
      const f = await dbGet('snd-' + k);
      if (f) add(ruta + '.ogg', new Uint8Array(await f.arrayBuffer()))    
}
    /* T20: solo scripts activos; si hay, se pregunta al exportar */
    const scriptsParaExport = typeof scriptsActivos === 'function' ? scriptsActivos() : (mod.scripts || []);
    if (scriptsParaExport.length) {
      const nombres = scriptsParaExport.map(s => s.name).join(', ');
      if (confirm('¿Incluir ' + scriptsParaExport.length + ' script(s) en el mod?\n' + nombres)) {
        scriptsParaExport.forEach((s, i) => {
          const ruta = typeof rutaExportScript === 'function' ? rutaExportScript(s, i) : `scripts/${slug(s.name) || 'script'}-${i + 1}.hxc`;
          add(ruta, enc(s.code));
        });
      }
    }
    add('_polymod_meta.json', enc({
      title: mod.folder,
      description: 'Hecho con ModLab',
      contributors: [{ name: 'Yo' }],
      api_version: '0.8.0',
      mod_version: '1.0.0',
      license: 'All rights reserved'    
}));
    add(`data/levels/${wid}.json`, enc({
      version: '1.0.0',
      name: w.name,
      titleAsset: 'storymenu/titles/' + wid,
      background: w.bg ? 'storymenu/backgrounds/' + wid : w.color,
      props: await tresProps(w.solo ? [] : await menuProps(add, wid), add),
      visible: true,
      songs: ids    
}));
    add(`images/storymenu/titles/${wid}.png`, w.title ? await pngBytes(w.title) : await titlePng(w.titleText || w.name));
    if (w.bg) add(`images/storymenu/backgrounds/${wid}.png`, await pngBytes(await fondoPng(w)));
    closeModal();
    await give(zip([...files]), mod.folder + '.zip', 'Descomprímelo dentro de la carpeta mods.');
    modal('Mod guardado', box => {
      el(box, 'div', `Semana con ${ids.length} canción(es).`);
      if (noInst.length) el(box, 'div', 'Sin Inst.ogg (no sonarán en el juego): ' + noInst.join(', '));
      if (skipped.length) el(box, 'div', 'Sin notas, no se incluyeron: ' + skipped.join(', '));
      btn(box, 'Listo', closeModal, 'main')
    })
  }
  catch (e) {
    await openSong(start_).catch(() => { });
    modal('No se pudo guardar', box => {
      el(box, 'div', String(e.message || e));
      btn(box, 'Volver', closeModal, 'main')    
})
  }
}

async function loadStyle() {
  for (const t of Object.values(noteTex)) t.img.close();
  for (const i of Object.values(hudImg)) i.close();
  noteTex = {};
  hudImg = {};
  for (const k in mod.special || {}) {
    const s = mod.special[k], img = await createImageBitmap(s.png), fr = s.xml ? parseAtlas(s.xml) : [];
    noteTex[k] = {
      img,
      d: DN.map((w, i) => fr.find(f => new RegExp(w + '|' + COLN[i], 'i').test(f.name) && !/hold|end|splash|static|press|confirm/i.test(f.name)) || fr[0] || whole(img, 'n'))    
}
  }
  for (const k in mod.hud || {}) hudImg[k] = await createImageBitmap(mod.hud[k]);
  dirty = true
}

function renombrar(name, folder) {
  return new Promise((ok, no) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction('p', 'readwrite'), o = t.objectStore('p'), g = o.get('mod');
      g.onsuccess = () => {
        if (g.result) o.put({ ...g.result, folder }, 'mod')      
};
      t.oncomplete = () => {
        r.result.close();
        ok()      
};
      t.onerror = () => no(t.error)
    }
  })
}
async function writeDB(name, pairs) {
  await new Promise((ok, no) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction('p', 'readwrite');
      for (const [k, v] of pairs) t.objectStore('p').put(v, k);
      t.oncomplete = () => {
        r.result.close();
        ok()      
};
      t.onerror = () => no(t.error)
    }
  })
}

/* siempre 3 props: si faltan, V-Slice deja a la vista los de la semana anterior */
async function tresProps(l, add) {
  if (l.length >= 3) return l;
  const c = document.createElement('canvas');
  c.width = c.height = 2;
  add('images/storymenu/props/modlab-vacio.png', await pngBytes(await cvBlob(c)));
  while (l.length < 3) l.push({ assetPath: 'storymenu/props/modlab-vacio' });
  return l;
}
