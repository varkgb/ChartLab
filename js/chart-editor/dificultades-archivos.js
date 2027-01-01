/* ---------- archivos de la canción (normal, erect y Pico Mix) ---------- */
let picoPropios = new Set();
function archivosCancion() {
  marcarDuenos();
  const name = songName(), id = slug(name) || 'cancion', by = 'ModLab';
  const q = mod.songs.find(q => q.id === mod.cur), cfg = cfgOf(q, notes);
  let base = BASE.filter(k => cfg.difs[k]);
  if (!base.length) base = ['normal'];
  const erect = ERECT.filter(k => cfg.difs[k]);
  const bf = ent('bf'), gf = ent('gf'), dad = ent('dad');
  /* a una dificultad vacía se le copia otra: primero de su mismo grupo */
  const
    flechas = (k, grupo) => notes[k].length ? notes[k] : notes[[...grupo, ...BASE, ...ERECT].find(x => notes[x].length) || k];
  const solo = cfg.pico === 'solo', pico = solo && bf.png ? bf.id : 'pico-playable', gfPico = gf.png ? gf.id : 'nene';
  if (solo && bf.png) picoPropios.add(bf.id);
  const
    folder = e => e.kind === 'bg' || e.kind === 'prop' ? `shared/images/stages/${slug(scene.stageId) || 'mi-escenario'}/` : 'shared/images/characters/';
  const
    imports = scene.list.filter(e => e.png).map(e => ({
      id: e.id,
      nombre: e.name,
      tipo: { bg: 'fondo', prop: 'objeto', extra: 'personaje extra', bf: 'jugador', dad: 'enemigo', gf: 'gf' }[e.kind],
      carpeta: folder(e),
      posicion: [Math.round(e.x), Math.round(e.y)],
      escala: e.s,
      capa: e.z    
}));
  const files = [['manifest.json', enc({ version: '1.0.0', songId: id, generatedBy: by })]];
  const
    version = ({ vari, difs, player, girl, sufAudio, tempo, extra }) => {
      const suf = vari ? '-' + vari : '';
      /* si esta versión no tiene música propia, se copia la normal */
      const
        propia = sufAudio && ['inst', 'voices', 'foe'].some(k => pistas[k + sufAudio]),
        p = k => pistas[propia ? k + sufAudio : k];
      const characters = { player, girlfriend: girl, opponent: dad.id };
      if (vari) characters.instrumental = vari;
      if (p('voices')?.ogg) {
        characters.playerVocals = [player];
        characters.opponentVocals = []      
}
      if (p('foe')?.ogg) characters.opponentVocals = [dad.id];
      const
        meta = {
          version: '2.2.4',
          songName: name,
          artist: 'Desconocido',
          charter: 'Yo',
          looped: false,
          timeFormat: 'ms',
          timeChanges: [{ t: 0, bpm: tempo }],
          playData: {
            songVariations: [],
            difficulties: difs,
            characters,
            stage: scene.custom ? scene.stageId : 'mainStage',
            noteStyle: scene.arrows?.id || 'funkin',
            ratings: Object.fromEntries(difs.map(k => [k, cfg.stars[k]])),
            album: 'volume1'          
},
          generatedBy: by,
          ...extra        
};
      const data = Object.fromEntries(difs.map(k => [k, flechas(k, difs).map(o => {
        if (!o.hoja) return o;
        /* k puede ser canta-ID → tercera:ID; si ya es tercera: se deja */
        let who = '';
        if (o.k && String(o.k).startsWith('tercera:')) who = String(o.k).slice(8);
        else if (o.k && String(o.k).startsWith('canta-')) who = String(o.k).slice(6);
        else if (o.k) who = String(o.k);
        else {
          const L = (scene.carriles || []).find(c => c.id === o.hoja);
          if (L?.quien?.startsWith('canta-')) who = L.quien.slice(6);
          else if (L?.quien) who = L.quien;
        }
        return { t: o.t, d: 4 + (o.d % 4), l: o.l || 0, k: 'tercera:' + who };
      })]));
      const
        chart = {
          version: '2.0.0',
          scrollSpeed: Object.fromEntries(difs.map(k => [k, aJuego(speeds[k])])),
          events: camEvents(data[difs[0]], evExport(difs)).map(q => q.e === 'ScrollSpeed' ? { ...q, v: { ...q.v, scroll: aJuego(q.v.scroll) } } : q),
          notes: data,
          generatedBy: by        
};
      files.push([`${id}-metadata${suf}.json`, meta], [`${id}-chart${suf}.json`, enc(chart)]);
      if (p('inst')?.ogg) files.push([`Inst${suf}.ogg`, p('inst').ogg]);
      if (p('voices')?.ogg) files.push([`Voices-${player}${suf}.ogg`, p('voices').ogg]);
      if (p('foe')?.ogg) files.push([`Voices-${dad.id}${suf}.ogg`, p('foe').ogg]);
      return meta
    };
  const bpmB = +$('bpm').value || 120, jugador = solo ? pico : bf.id, girl = solo ? gfPico : gf.id;
  const
    main = version({ vari: '', difs: base, player: jugador, girl, sufAudio: '', tempo: bpmB, extra: { charterImports: imports } });
  if (erect.length) {
    version({ vari: 'erect', difs: erect, player: jugador, girl, sufAudio: 'E', tempo: +$('bpmE').value || bpmB });
    main.playData.songVariations.push('erect')
  }
  if (cfg.pico === 'both') {
    version({ vari: 'pico', difs: base, player: 'pico-playable', girl: gfPico, sufAudio: 'P', tempo: bpmB });
    main.playData.songVariations.push('pico')
  }
  for (const f of files) if (f[0].includes('-metadata')) f[1] = enc(f[1]);
  return { id, files }
}

