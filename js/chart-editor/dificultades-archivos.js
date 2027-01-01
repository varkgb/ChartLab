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
  const fuera = new Set();
  let durInst = 0, ultima = 0;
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
      if (p('voices')?.ogg || p('voices')?.mp3 || p('voices')?.audio) {
        characters.playerVocals = [player];
        characters.opponentVocals = []      
}
      if (p('foe')?.ogg || p('foe')?.mp3 || p('foe')?.audio) characters.opponentVocals = [dad.id];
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
      /* V-Slice cuenta todas las notas para el porcentaje: las que caen después
         del final del Inst nunca aparecen, así que no se exportan */
      const dur = p('inst')?.buf?.duration, fin = dur ? dur * 1000 - 50 : Infinity;
      const data = Object.fromEntries(difs.map(k => [k, flechas(k, difs).filter(o => {
        if (o.t < fin) return true;
        fuera.add(o);
        durInst = dur;
        ultima = Math.max(ultima, o.t / 1000);
        return false;
      }).map(o => {
        if (!o.hoja) return o;
        /* Carril extra → lado enemigo; el extra canta con ChChangeChar */
        return { t: o.t, d: 4 + (o.d % 4), l: o.l || 0 };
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
      const audioBlob = (q) => q?.ogg || q?.mp3 || q?.audio || null;
      const audioExt = (q) => q?.ogg ? 'ogg' : (q?.mp3 ? 'mp3' : (q?.ext || 'ogg'));
      if (audioBlob(p('inst'))) files.push([`Inst${suf}.` + audioExt(p('inst')), audioBlob(p('inst'))]);
      if (audioBlob(p('voices'))) files.push([`Voices-${player}${suf}.` + audioExt(p('voices')), audioBlob(p('voices'))]);
      if (audioBlob(p('foe'))) files.push([`Voices-${dad.id}${suf}.` + audioExt(p('foe')), audioBlob(p('foe'))]);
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
  const reloj = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  if (fuera.size) alert(`⚠ Aviso (se sigue exportando): en «${name}» el Inst dura ${reloj(durInst)} y hay notas hasta ${reloj(ultima)}. Las ${fuera.size} notas que pasan del final no van en el mod, pero siguen guardadas en tu chart. Si las quieres, carga el Inst completo en 🎵 Audio.`);
  return { id, files }
}

