function showLen() {
  $('ln').value = hasLast() ? lenOf(last) : 0;
  dirty = true
}

function el(p, tag, text, cls) {
  const e = document.createElement(tag);
  if (text != null) e.textContent = text;
  if (cls) e.className = cls;
  p.append(e);
  return e
}

function btn(p, text, fn, cls) {
  const b = el(p, 'button', text, cls);
  b.onclick = fn;
  return b
}

async function openStage() {
  cineH.reset();
  mode = 'h';
  testing = true;
  editing = false;
  st.style.display = 'block';
  $('pb').style.display = '';
  bar();
  $('test').textContent = '✖ Salir';
  layout();
  reset();
  closeModal(true);
  modal('Modo horizontal', (box, close) => {
    el(box, 'div', 'Gira el teléfono si hace falta. Con ⏸ abres el editor.');
    btn(box, '▶ Jugar', async () => {
      close();
      if (typeof cineAppOnTestStart === 'function') await cineAppOnTestStart();
      start();
    }, 'main');
    btn(box, '✏️ Editar escena', () => {
      close();
      edit()    
});
    btn(box, 'Salir', leave)
  });
  /* gira el teléfono de verdad; si no se puede, layout() lo gira con CSS */
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    await screen.orientation.lock('landscape');
  } catch (e) { }
  layout()
}

function pauseMenu() {
  stop();
  closeModal(true);
  modal('Pausa', (box, close) => {
    box.classList.add('hm');
    const g = el(box, 'div', null, 'grid');
    btn(g, '▶ Continuar', () => {
      close();
      if (cur >= len) reset();
      start()    
}, 'main');
    btn(g, '🔁 Reiniciar', () => {
      close();
      reset();
      start()    
});
    const
      sec = (t, items) => btn(g, t, () => modal(t, b => {
        const q = el(b, 'div', null, 'grid');
        for (const [n, f] of items) btn(q, n, f);
        btn(b, '← Volver a la pausa', pauseMenu)
      }));
    btn(g, '📥 Importar', importarTodo);
    sec('🎵 Canción', [['⏱ Saltar a un tiempo', saltarMenu], ['⚙ Ritmo y velocidad', rhythm]]);
    sec('🧍 Personajes', [
      ['🧍 Posición de personaje', () => posEditor('bf')],
      ['🎥 Cámara', () => camMenu('bf')],
    ]);
    sec('🖼 Escena', [
      ['✏️ Editar escena', () => { closeModal(); edit() }],
      ['➕ Agregar fondo, objeto o personaje', addMenu],
      ['📦 Objetos (animación on/off y velocidad)', () => typeof listaObjetos === 'function' && listaObjetos()],
      ['🎬 Cinemáticas (inicio/final)', () => typeof cineMenu === 'function' ? cineMenu() : say('Cinemáticas no disponibles')]]);
    sec('🏹 Flechas y vida', [
      ['💀 Instakill, daño y especiales', () => specialMenu()],
      [canDie ? '💀 Morir: sí' : '🛡 Morir: no', () => {
        canDie = !canDie;
        try {
          localStorage.setItem('fnf-die', canDie ? 'si' : 'no')        
} catch (e) { }
        pauseMenu()      
}]]);
    btn(g, '⚔ Mecánicas', () => typeof mecanicasHub === 'function' ? mecanicasHub() : mecMenu());
    if (typeof cineMenu === 'function') btn(g, '🎬 Cinemáticas', cineMenu);
    btn(g, '💾 Guardar mod en ZIP', () => {
      leave();
      saveZip()    
});
    btn(g, '✖ Salir', () => {
      close();
      leave()    
})
  })
}


const
  reloj = ms => {
    const s = Math.max(0, ms) / 1000;
    return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')  
};
function saltarMenu() {
  modal('Saltar a un tiempo', box => {
    const max = Math.floor(len / 1000);
    el(box, 'div', `Vas en ${reloj(cur)} (segundo ${Math.floor(Math.max(0, cur) / 1000)}).`);
    el(box, 'b', `Límite: ${reloj(len)} (puedes saltar del segundo 0 al ${max}).`);
    const
      n = inp_(box, 'Segundo (o minuto:segundo, ej. 1:25)', 'text', String(Math.floor(Math.max(0, cur) / 1000)));
    n.inputMode = 'decimal';
    const barra = el(box, 'input');
    barra.type = 'range';
    barra.min = 0;
    barra.max = max;
    barra.value = Math.floor(Math.max(0, cur) / 1000);
    barra.setAttribute('aria-label', 'Tiempo');
    const msg = el(box, 'div', '');
    msg.setAttribute('role', 'alert');
    barra.oninput = () => {
      n.value = barra.value;
      msg.textContent = reloj(barra.value * 1000)    
};
    n.oninput = () => {
      const t = leer();
      if (t !== null) barra.value = t    
};
    const
      leer = () => {
        const m = n.value.trim().replace(',', '.').match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
        return m ? (+m[1] || 0) * 60 + +m[2] : null
      };
    const
      saltar = jugar => () => {
        const t = leer();
        if (t === null) return msg.textContent = 'Escribe un número, por ejemplo 45 o 1:25.';
        if (t > max) return msg.textContent = `Te pasaste: el máximo es ${max} (${reloj(len)}).`;
        closeModal();
        from = t * 1000;
        reset();
        if (jugar) start(); else {
          cur = from;
          $('pb').textContent = '▶';
          dirty = true        
}
        $('seek').value = cur
      };
    btn(box, '▶ Saltar y jugar', saltar(true), 'main');
    btn(box, '⏸ Saltar y quedarme en pausa', saltar(false));
    btn(box, 'Volver', pauseMenu)
  })
}

function field(box, label, value) {
  el(box, 'div', label);
  const i = el(box, 'input');
  i.type = 'text';
  i.value = value || '';
  return i
}

function addMenu() {
  /* quita extras fantasma de importaciones canceladas */
  scene.list = scene.list.filter(q => q.kind !== 'extra' || q.png || media.get(q.uid));
  modal('¿Qué quieres agregar?', box => {
    btn(box, '🧍 Personaje extra', () => importChar('extra'), 'main');
    btn(box, '🖼 Escena de atrás (fondo)', () => importImages('bg'), 'main');
    btn(box, '📦 Objeto', () => importImages('prop'), 'main');
    btn(box, 'Volver', pauseMenu)
  })
}

function recMenu() {
  if (testing) leave();
  stop();
  modal('¿A quién vas a chartear?', (box, close) => {
    if (!aud.inst && !aud.voices) {
      el(box, 'div', 'Primero carga la música.');
      btn(box, '🎵 Cargar música', () => $('aud').onclick(), 'main');
      btn(box, 'Cancelar', close);
      return
    }
    el(box, 'div', `Dificultad ${ES[$('dif').value]}, ${bpm()} BPM, velocidad ${speeds[$('dif').value]}`);
    const go = (label, who) => btn(box, label, () => {
      close();
      record(who)    
}, 'main');
    go('🎛 Unificado (4 carriles)', { base: 0, name: 'Unificado', uni: true });
    go('Jugador', { base: 0, name: 'Jugador' });
    go('Enemigo', { base: 4, name: 'Enemigo' });
    for (const e of scene.list.filter(q => q.kind === 'extra' && q.png)) go(e.name, { base: 4, name: e.name, kind: 'canta-' + e.id });
    btn(box, 'Cancelar', close)
  })
}

function syncName() {
  const q = mod.songs.find(q => q.id === mod.cur);
  if (q && $('name').value.trim()) {
    q.name = $('name').value.trim();
    refresh()  
}
}

function menuFrame(m, img) {
  const fr = m.xml ? parseAtlas(m.xml) : [];
  if (!fr.length) return { prefix: 'idle', f: whole(img, 'idle0000') };
  const names = [...new Set(fr.map(baseName))], prefix = detect('idle', names) ?? names[0];
  return { prefix, f: fr.find(q => baseName(q) === prefix) }
}

function specialMenu(solo) {
  full('Notas especiales', box => {
    el(box, 'div', 'Tipos por defecto y personalizados. Sin textura se ve un simbolo en el chart. Elige el tipo arriba en Tipo de nota y toca el chart.');
    const g = el(box, 'div', null, 'grid');
    btn(g, '💀 Insta-kill', () => specialKind('instakill'), solo === 'instakill' ? 'main' : '');
    btn(g, '⊘ Daño', () => specialKind('hurt'), solo === 'hurt' ? 'main' : '');
    btn(g, '✨ Curar vida', () => specialKind('heal'), solo === 'heal' ? 'main' : '');
    btn(g, '❗ Obligatoria', () => specialKind('musthit'), solo === 'musthit' ? 'main' : '');
    btn(g, '➕ Flecha custom…', () => nuevaCustomNota());
    for (const k of Object.keys(mod.specialCfg || {})) {
      if (k === 'instakill' || k === 'hurt' || k === 'heal' || k === 'musthit') continue;
      btn(g, '✦ ' + (mod.specialCfg[k].nombre || k), () => specialKind(k));
    }
    if (typeof mecanicasHub === 'function') btn(box, '← Mecánicas', () => typeof modalAtras === 'function' ? modalAtras() : mecanicasHub());
    btn(box, '✔ Listo', () => { syncNtypeOptions?.(); styleMenu(); }, 'main');
  });
  if (typeof solo === 'string') specialKind(solo);
}

function nuevaCustomNota() {
  const id = 'custom' + Date.now().toString(36);
  const nombre = (prompt('Nombre de la flecha custom', 'Mi flecha') || 'Mi flecha').trim();
  mod.specialCfg = mod.specialCfg || {};
  mod.specialCfg[id] = { nombre, efecto: 'dano', dano: 15, cura: 10, anim: 'seco', shake: false, scale: 1 };
  save();
  syncNtypeOptions?.();
  specialKind(id);
}

function specialKind(k) {
  mod.specialCfg = mod.specialCfg || {};
  const defaults = {
    instakill: { efecto: 'kill', dano: 100, anim: 'seco', shake: false, scale: 1 },
    hurt: { efecto: 'dano', dano: 20, anim: 'seco', shake: false, scale: 1 },
    heal: { efecto: 'heal', cura: 15, anim: 'fluido', shake: false, scale: 1 },
    musthit: { efecto: 'musthit', anim: 'seco', shake: false, scale: 1 }
  };
  const c = mod.specialCfg[k] || (mod.specialCfg[k] = { ...(defaults[k] || { efecto: 'dano', dano: 15, cura: 10, scale: 1, anim: 'seco' }) });
  if (!c.efecto) c.efecto = defaults[k]?.efecto || 'dano';

  full((typeof KINDS !== 'undefined' && KINDS[k]) || c.nombre || k, box => {
    const s = mod.special?.[k];
    const desc = {
      kill: 'Al tocarla te mata. Sin textura: ✖ roja.',
      dano: 'Al tocarla quita vida. Sin textura: ⊘ roja.',
      heal: 'Al tocarla cura vida. Sin textura: ✨ verde.',
      musthit: 'Si la tocas, sigues. Si la dejas pasar, mueres. Sin textura: ❗.',
      evento: 'Al tocarla dispara un tipo de evento del chart.',
      mecanica: 'Al tocarla activa atacar o esquivar.'
    };
    el(box, 'div', desc[c.efecto] || 'Flecha personalizada.');

    /* Efecto (sobre todo en custom) */
    if (!defaults[k] || k.startsWith('custom')) {
      const nom = inp_(box, 'Nombre', 'text', c.nombre || k);
      nom.onchange = () => { c.nombre = nom.value.trim() || k; save(); syncNtypeOptions?.(); };
      const ef = sel_(box, 'Qué hace al tocarla', [
        ['kill', 'Insta-kill (mata)'],
        ['dano', 'Quita vida'],
        ['heal', 'Da vida'],
        ['musthit', 'Obligatoria (fallar = muerte)'],
        ['evento', 'Activar evento (por nombre)'],
        ['mecanica', 'Activar mecánica atacar/esquivar']
      ], c.efecto);
      ef.onchange = () => { c.efecto = ef.value; save(); specialKind(k); };
    }

    if (c.efecto === 'dano' || c.efecto === 'kill') {
      if (c.efecto === 'dano') {
        const d = inp_(box, 'Daño (% de vida)', 'number', c.dano ?? 20);
        d.min = 1; d.max = 100;
        d.onchange = () => { c.dano = Math.min(100, Math.max(1, +d.value || 20)); save(); };
      }
      const anim = sel_(box, 'Cómo cambia la vida', [
        ['seco', 'De golpe (instante)'],
        ['fluido', 'Fluido (barra baja despacio)'],
        ['shake', 'Fluido + temblor de pantalla']
      ], c.shake ? 'shake' : (c.anim || 'seco'));
      anim.onchange = () => {
        c.anim = anim.value === 'shake' ? 'fluido' : anim.value;
        c.shake = anim.value === 'shake';
        save();
        specialKind(k);
      };
      if (c.anim === 'fluido' || c.shake) {
        const ms = inp_(box, 'Duración de la bajada (segundos)', 'number', c.animMs ?? 0.6);
        ms.min = 0.1; ms.max = 5; ms.step = 0.1;
        ms.onchange = () => { c.animMs = Math.min(5, Math.max(0.1, +ms.value || 0.6)); save(); };
        el(box, 'small', 'La vida REAL se resta al tocar. La barra solo es visual y tarda este tiempo en llegar.');
      }
    }
    if (c.efecto === 'heal') {
      const d = inp_(box, 'Vida que cura (%)', 'number', c.cura ?? 15);
      d.min = 1; d.max = 100;
      d.onchange = () => { c.cura = Math.min(100, Math.max(1, +d.value || 15)); save(); };
      const anim = sel_(box, 'Cómo sube la vida', [
        ['seco', 'De golpe'],
        ['fluido', 'Fluido']
      ], c.anim || 'fluido');
      anim.onchange = () => { c.anim = anim.value; save(); specialKind(k); };
      if (c.anim === 'fluido') {
        const ms = inp_(box, 'Duración de la subida (segundos)', 'number', c.animMs ?? 0.5);
        ms.min = 0.1; ms.max = 5; ms.step = 0.1;
        ms.onchange = () => { c.animMs = Math.min(5, Math.max(0.1, +ms.value || 0.5)); save(); };
      }
    }
    if (c.efecto === 'evento') {
      const ev = inp_(box, 'Nombre del evento (ej. ChShake)', 'text', c.evento || '');
      ev.onchange = () => { c.evento = ev.value.trim(); save(); };
    }
    if (c.efecto === 'mecanica') {
      const m = sel_(box, 'Mecánica', [['attack', 'Atacar'], ['dodge', 'Esquivar']], c.mecanica || 'dodge');
      m.onchange = () => { c.mecanica = m.value; save(); };
    }

    el(box, 'h3', 'Textura de la flecha');
    const fmt = sel_(box, 'Formato', [
      ['pngxml', 'XML + PNG'],
      ['astcxml', 'XML + ASTC'],
      ['una', 'Una sola imagen'],
      ['cuatro', '4 imágenes (left down up right)']
    ], 'pngxml');
    const zona = el(box, 'div');
    const prev = el(box, 'div');
    prev.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;min-height:48px';
    const mostrarPrev = async () => {
      prev.textContent = '';
      if (!mod.special?.[k]?.png) {
        el(prev, 'div', 'Sin textura — se usa el simbolo por defecto.');
        return;
      }
      miniatura(prev, mod.special[k].png);
      el(prev, 'span', 'Vista previa');
    };
    const setTex = async v => {
      mod.special = { ...mod.special, [k]: { ...(mod.special?.[k] || {}), ...v } };
      await loadStyle();
      save();
      specialKind(k);
    };
    const pintarFmt = () => {
      zona.textContent = '';
      let atlas = {};
      const both = async () => {
        if (atlas.png && atlas.xml) await setTex({ png: atlas.png, xml: atlas.xml });
      };
      if (fmt.value === 'pngxml' || fmt.value === 'astcxml') {
        fileIn(zona, fmt.value === 'astcxml' ? 'Imagen ASTC' : 'Imagen PNG', async f => {
          atlas.png = await asImage(f);
          await both();
        });
        fileIn(zona, 'Su XML', async f => {
          atlas.xml = await f.text();
          await both();
        });
      } else if (fmt.value === 'una') {
        fileIn(zona, 'Una sola imagen', async f => setTex({ png: await asImage(f), xml: '' }));
      } else {
        fileIn(zona, '4 imagenes (left, down, up, right)', async fs => {
          const items = DN.map(w => {
            const file = fs.find(f => f.name.toLowerCase().includes(w));
            if (!file) throw Error('Falta la imagen de ' + w);
            return { name: w + '0000', file };
          });
          await setTex(await pack(items));
        }, true);
      }
    };
    fmt.onchange = pintarFmt;
    pintarFmt();
    mostrarPrev();

    /* Tamaño comparado con flecha normal */
    el(box, 'h3', 'Tamaño en el chart');
    const sc = inp_(box, 'Escala (1 = tamaño normal)', 'number', c.scale ?? 1);
    sc.min = 0.4; sc.max = 2.5; sc.step = 0.05;
    sc.onchange = () => { c.scale = Math.min(2.5, Math.max(0.4, +sc.value || 1)); save(); dirty = true; };
    el(box, 'div', 'Si la skin sale muy chica o grande, sube o baja la escala. 1 se parece a una flecha normal.');

    if (s) btn(box, 'Quitar textura', async () => {
      delete mod.special[k];
      await loadStyle();
      save();
      specialKind(k);
    });

    el(box, 'h3', 'Sonido al tocar');
    fileIn(box, 'Sonido (.ogg)', async f => {
      await dbPut('snd-' + k, f);
      if (typeof cargarSonido === 'function') await cargarSonido(k);
      say('Sonido listo');
    });

    if (k.startsWith('custom')) {
      btn(box, '🗑 Borrar este tipo', () => {
        if (!confirm('¿Borrar esta flecha custom?')) return;
        delete mod.specialCfg[k];
        if (mod.special) delete mod.special[k];
        save();
        syncNtypeOptions?.();
        specialMenu();
      });
    }
    btn(box, '← Notas especiales', () => typeof modalAtras === 'function' ? modalAtras() : specialMenu());
    btn(box, '✔ Listo', () => { syncNtypeOptions?.(); styleMenu(); }, 'main');
  });
}

function lettersMenu() {
  const
    o = mod.look = { fill: '#3ee6ff', line: '#111111', font: 'Impact, system-ui', size: 130, words: {}, ...mod.look };
  full('Letras y números', box => {
    const prev = el(box, 'div');
    prev.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;background:#555;padding:6px;border-radius:8px';
    for (const k in mod.hud || {}) miniatura(prev, mod.hud[k]);
    const words = {};
    for (const k of ['sick', 'good', 'bad', 'shit', 'ready', 'set', 'go']) {
      words[k] = inp_(box, 'Palabra para ' + HUD[k][0], 'text', o.words[k] ?? HUD[k][0])    
}
    const
      fill = inp_(box, 'Color de las letras', 'color', o.fill),
      line = inp_(box, 'Color del borde', 'color', o.line),
      font = sel_(box, 'Tipo de letra', [
        ['Impact, system-ui', 'Gruesa'],
        ['Comic Sans MS, cursive', 'Cómic'],
        ['monospace', 'Retro'],
        ['Georgia, serif', 'Elegante']], o.font),
      size = inp_(box, 'Tamaño', 'number', o.size);
    btn(box, '✨ Crear todas con este estilo', async () => {
      Object.assign(o, { fill: fill.value, line: line.value, font: font.value, size: Math.max(30, Math.min(300, +size.value || 130)) });
      for (const k in words) o.words[k] = words[k].value || HUD[k][0];
      mod.hud = {};
      for (const k in HUD) mod.hud[k] = await drawText(o.words[k] ?? HUD[k][0], o);
      await loadStyle();
      save();
      lettersMenu()
    }, 'main');
    el(box, 'b', 'O usa tus propias imágenes');
    const which = sel_(box, '¿Cuál vas a cambiar?', Object.keys(HUD).map(k => [k, HUD[k][0]]), 'sick');
    fileIn(box, 'Imagen (.png o .astc)', async f => {
      mod.hud = { ...mod.hud, [which.value]: await asImage(f) };
      await loadStyle();
      save();
      lettersMenu()    
});
    if (mod.hud) btn(box, 'Volver a las originales', async () => {
      delete mod.hud;
      await loadStyle();
      save();
      lettersMenu()    
});
    btn(box, '✔ Listo', styleMenu, 'main')
  })
}

async function slotsMenu() {
  stop();
  save();
  const s = await slotInfo();
  const me = s.list.find(q => q.db === s.active);
  if (me) me.name = mod.folder;
  await setSlots(s);
  full('Mis mods guardados', (box, close) => {
    for (const q of s.list) {
      const on = q.db === s.active, d = el(box, 'details', null, 'mod');
      d.open = on;
      el(d, 'summary', (on ? '✅ ' : '') + (q.name || 'Sin nombre'));
      const g = el(d, 'div', null, 'grid');
      btn(g, '✏️ Cambiar nombre', async () => {
        const n = clean(prompt('Nuevo nombre', q.name || '') || '');
        if (!n) return;
        if (on) {
          mod.folder = n;
          save();
          refresh()        
} else await renombrar(q.db, n);
        q.name = n;
        await setSlots(s);
        slotsMenu()
      });
      if (!on) {
        btn(g, 'Abrir', () => goSlot(q.db, s));
        btn(g, '🗑 Borrar', () => modal('¿Borrar ' + (q.name || 'este mod') + '?', b => {
          btn(b, 'Sí, borrar', async () => {
            indexedDB.deleteDatabase(q.db);
            s.list = s.list.filter(x => x !== q);
            await setSlots(s);
            slotsMenu()          
}, 'main');
          btn(b, 'No', slotsMenu)
        }))
      }
    }
    const
      f = field(box, 'Nombre de carpeta', ''),
      c = field(box, 'Primera canción (para un mod nuevo)', ''),
      msg = el(box, 'div', '');
    btn(box, '➕ Mod nuevo (no borra los otros)', async () => {
      const folder = clean(f.value), name = c.value.trim();
      if (!folder || !slug(name)) return msg.textContent = 'Escribe los dos nombres.';
      const db = 'charter-fnf-' + Date.now();
      await writeDB(db, [
        [
          'mod',
          { folder, cur: 'c1', week: { name: folder.toUpperCase(), color: '#F9CF51', title: null }, songs: [{ id: 'c1', name }] }]]);
      s.list.push({ db, name: folder });
      await goSlot(db, s)
    }, 'main');
    btn(box, '💾 Copia de todos los mods', Hist.respaldar);
    btn(box, '📂 Restaurar una copia', Hist.elegir);
    btn(box, '📑 Guardar una copia del mod actual', async () => {
      const
        keys = await idb('readonly', o => o.getAllKeys()),
        vals = await idb('readonly', o => o.getAll()),
        db = 'charter-fnf-' + Date.now(),
        name = clean(f.value) || (mod.folder || 'mod') + ' copia';
      await writeDB(db, keys.map((k, i) => [k, k === 'mod' ? { ...vals[i], folder: name } : vals[i]]));
      s.list.push({ db, name });
      await setSlots(s);
      slotsMenu()
    });
    btn(box, 'Cerrar', close)
  })
}
