/* ---------- gestión de canciones del mod (T15) ---------- */
const TRACK_KEYS = Object.keys(TRACK);

async function borrarCancionDB(id) {
  await idb('readwrite', o => {
    o.delete('song-' + id);
    o.delete('scene-' + id);
    for (const k of TRACK_KEYS) o.delete(`aud-${id}-${k}`);
  }).catch(() => { });
}

async function cancionesMenu(volver) {
  stop();
  save();
  full('Canciones del mod', (box, close) => {
    const msg = el(box, 'div', '');
    msg.setAttribute('role', 'alert');
    el(box, 'small', 'Cada canción guarda sus notas, eventos, BPM, velocidades y audios por separado. Al cambiar de una a otra no se pierde nada.');

    const lista = el(box, 'div');
    const pintar = () => {
      lista.textContent = '';
      mod.songs.forEach((q, i) => {
        const fila = el(lista, 'div', null, 'mod');
        const tit = el(fila, 'b', `${i + 1}. ${q.name}${q.id === mod.cur ? ' (abierta)' : ''}`);
        const r = el(fila, 'div', null, 'grid');

        btn(r, '✏️ Abrir', async () => {
          close();
          await openSong(q.id);
          say('Canción abierta: ' + q.name);
        }, q.id === mod.cur ? '' : 'main');

        btn(r, '📝 Nombre', async () => {
          const v = (prompt('Nuevo nombre de la canción', q.name) || '').trim();
          if (!slug(v)) return;
          if (mod.songs.some(o => o !== q && slug(o.name) === slug(v))) {
            msg.textContent = 'Ese nombre ya está en uso.';
            return;
          }
          q.name = v;
          if (q.id === mod.cur) $('name').value = v;
          else {
            const d = await dbGet('song-' + q.id);
            if (d) await dbPut('song-' + q.id, { ...d, name: v });
          }
          save();
          refresh();
          pintar();
        });

        if (i > 0) btn(r, '⬆', () => {
          mod.songs.splice(i - 1, 0, ...mod.songs.splice(i, 1));
          save();
          refresh();
          pintar();
        });
        if (i < mod.songs.length - 1) btn(r, '⬇', () => {
          mod.songs.splice(i + 1, 0, ...mod.songs.splice(i, 1));
          save();
          refresh();
          pintar();
        });

        if (mod.songs.length > 1) btn(r, '🗑 Borrar', () => {
          modal('¿Borrar «' + q.name + '»?', b2 => {
            el(b2, 'div', 'Se borran sus notas, eventos, audios y escena guardados. Las demás canciones no se tocan.');
            btn(b2, 'Sí, borrar', async () => {
              const resto = mod.songs.filter(o => o !== q);
              if (q.id === mod.cur) await openSong(resto[0].id);
              mod.songs = resto;
              await borrarCancionDB(q.id);
              save();
              refresh();
              closeModal();
              cancionesMenu(volver);
            }, 'main');
            btn(b2, 'No', () => { closeModal(); cancionesMenu(volver); });
          });
        });
      });
    };
    pintar();

    el(box, 'hr');
    const nw = field(box, 'Nombre de la canción nueva', '');
    btn(box, '➕ Añadir canción', async () => {
      const name = nw.value.trim();
      if (!slug(name)) {
        msg.textContent = 'Escribe un nombre.';
        return;
      }
      if (mod.songs.some(q => slug(q.name) === slug(name))) {
        msg.textContent = 'Ese nombre ya está en uso.';
        return;
      }
      const id = 'c' + Date.now();
      await dbPut('song-' + id, {
        name,
        bpm: 120,
        bpmE: '',
        bpmf: '',
        notes: vacias(),
        events: [],
        speeds: { easy: 1.1, normal: 1.4, hard: 1.7, erect: 2.1, nightmare: 2.5 },
        dif: 'normal'
      });
      /* Escena propia vacía: no reutiliza personajes ni props de otra canción */
      await dbPut('scene-' + id, {
        stageId: 'mi-escenario',
        custom: false,
        list: [blank('gf'), blank('dad'), blank('bf')],
        carriles: []
      });
      for (const k of TRACK_KEYS) await dbPut(`aud-${id}-${k}`, null).catch(() => { });
      for (const k of ['ini', 'fin', 'bg']) await dbPut(`cine-${id}-${k}`, null).catch(() => { });
      /* Sonidos de muerte por defecto (no heredar retry del mod anterior) */
      for (const k of ['loss', 'over', 'retry']) await dbPut('snd-' + k, null).catch(() => { });
      mod.songs.push({ id, name });
      save();
      close();
      await openSong(id);
      say('Canción nueva limpia. Carga su música con 🎵 Audio.');
    }, 'main');

    btn(box, '⭐ Dificultades y estrellas', () => {
      close();
      difsMenu(null, () => cancionesMenu(volver));
    });

    btn(box, 'Listo', () => {
      close();
      if (volver) volver();
    });
  });
}

$('nueva').onclick = () => cancionesMenu();
