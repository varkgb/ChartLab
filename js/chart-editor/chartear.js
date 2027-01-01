function record(who) {
  const
    tempo = who.base ? bpmFoe() : bpm(),
    step = 240000 / tempo / +$('snap').value,
    beat = 60000 / tempo,
    press = {},
    fresh = new Set();
  const mine = o => who.uni ? !!o.uni : who.hoja ? o.hoja === who.hoja : !o.hoja && o.d >= who.base && o.d < who.base + 4 && (who.base === 0 || (o.k || '') === (who.kind || ''));
  const L = list();
  snapshot();
  let open = true;
  recOn = true;
  const p = el(document.body, 'div');
  p.id = 'recp';
  const top = el(p, 'div', null, 'top'), info = el(top, 'span');
  btn(top, '⏮ Inicio', () => {
    releaseAll();
    stop();
    cur = -1500;
    start()  
});
  const toggle = btn(top, '⏸', () => {
    if (playing) {
      releaseAll();
      stop();
      cur = Math.max(0, cur)    
} else start()  
});
  btn(top, '✔ Listo', () => {
    releaseAll();
    open = false;
    recOn = false;
    stop();
    p.remove();
    cur = Math.max(0, cur);
    fit();
    save();
    $('seek').value = cur;
    say('Chart guardado.')
  }, 'main');
  const help = el(p, 'div'), cn = el(p, 'canvas'), x = cn.getContext('2d'), pads = el(p, 'div', null, 'pads');
  const
    geoR = () => {
      const H_ = cn.clientHeight, line = H_ * .8, v = H_ / 2200;
      return { H_, line, v, lw: cn.clientWidth / 4 }    
};
  /* solo ajusta si ya cayo casi sobre el ritmo: asi no se corre si el BPM no es exacto */
  const
    soft = raw => {
      const g_ = Math.round(raw / step) * step;
      return +(Math.abs(g_ - raw) <= 30 ? g_ : raw).toFixed(3)    
};
  function release(id) {
    for (const key in press) {
      const q = press[key];
      if (q.id !== id) continue;
      delete press[key];
      q.pad.style.background = '';
      const dur = cur - q.raw;
      if (dur > Math.max(220, step * 1.6)) q.o.l = +dur.toFixed(3)
    }
    save()
  }
  function releaseAll() {
    for (const q of Object.values(press)) release(q.id)  
}
  const btns = [], dedos = {};
  function hit(i, id, junto) {
    const b = btns[i], key = id + ':' + i;
    if (press[key]) return;
    const t = junto ?? soft(Math.max(0, playing ? clock() : cur)), d = who.base + i;
    const at = L.findIndex(o => mine(o) && o.d % 4 === i && Math.abs(o.t - t) < step * .6);
    if (at >= 0) {
      if (fresh.has(L[at])) return;
      L.splice(at, 1)    
}
    const o = { t, d };
    if (who.kind) o.k = who.kind;
    if (who.uni) o.uni = true;
    if (who.hoja) o.hoja = who.hoja;
    L.push(o);
    L.sort((a, b) => a.t - b.t);
    fresh.add(o);
    press[key] = { id, o, raw: cur, pad: b };
    b.style.background = COL[i];
    save();
    return t
  }
  ['◀', '▼', '▲', '▶'].forEach((sym, i) => {
    const b = el(pads, 'button', sym);
    btns.push(b);
    b.style.color = b.style.borderColor = COL[i];
    b.onpointerdown = ev => {
      ev.preventDefault();
      if (!playing) return;
      b.setPointerCapture(ev.pointerId);
      const t = hit(i, ev.pointerId);
      dedos[ev.pointerId] = { i, t, en: performance.now() }
    };
    /* deslizar: la otra flecha queda a la vez (doble) si el dedo pasa rápido */
    b.onpointermove = ev => {
      const q = dedos[ev.pointerId];
      if (!q || !playing) return;
      const
        r = pads.getBoundingClientRect(),
        j = Math.max(0, Math.min(3, Math.floor((ev.clientX - r.left) / r.width * 4)));
      if (j === q.i) return;
      q.i = j;
      const doble = performance.now() - q.en < 250;
      if (!doble) release(ev.pointerId);
      const t = hit(j, ev.pointerId, doble ? q.t : undefined);
      if (!doble) {
        q.t = t;
        q.en = performance.now()      
}
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = ev => {
      delete dedos[ev.pointerId];
      release(ev.pointerId)    
};
    b.oncontextmenu = ev => ev.preventDefault()
  });
  /* en pausa: arrastrar recorre la cancion y tocar una nota la borra */
  let drag = null;
  cn.onpointerdown = ev => {
    if (playing) return;
    cn.setPointerCapture(ev.pointerId);
    drag = { x: ev.offsetX, y: ev.offsetY, ly: ev.offsetY, moved: false }
  };
  cn.onpointermove = ev => {
    if (!drag) return;
    if (Math.abs(ev.offsetY - drag.y) > 10) drag.moved = true;
    if (drag.moved) {
      cur = Math.max(0, Math.min(len, cur - (ev.offsetY - drag.ly) / geoR().v));
      drag.ly = ev.offsetY    
}
  };
  cn.onpointercancel = () => drag = null;
  cn.onpointerup = () => {
    if (!drag) return;
    const q = drag;
    drag = null;
    if (q.moved) return;
    const { line, v, lw } = geoR(), lane_ = Math.floor(q.x / lw);
    let best = -1, dist = 34;
    L.forEach((o, i) => {
      if (!mine(o) || o.d % 4 !== lane_) return;
      const y = line + (o.t - cur) * v, end = y + (o.l || 0) * v, d = q.y >= y && q.y <= end ? 0 : Math.abs(q.y - y);
      if (d < dist) {
        dist = d;
        best = i      
}
    });
    if (best >= 0) {
      L.splice(best, 1);
      save()    
}
  };
  const
    paint = () => {
      if (!open) return;
      requestAnimationFrame(paint);
      const W_ = cn.clientWidth, { H_, line, v, lw } = geoR();
      if (cn.width !== W_ || cn.height !== H_) {
        cn.width = W_;
        cn.height = H_      
}
      x.clearRect(0, 0, W_, H_);
      const Y = t => line + (t - cur) * v;
      for (let d = 0; d < 4; d++) {
        x.fillStyle = COL[d] + (Object.values(press).some(q => q.o.d % 4 === d) ? '55' : '1c');
        x.fillRect(d * lw + 1, 0, lw - 2, H_)
      }
      for (let k = Math.max(0, Math.floor((cur - line / v) / beat)); Y(k * beat) < H_; k++) {
        x.fillStyle = k % 4 ? '#ffffff22' : '#ffffff77';
        x.fillRect(0, Y(k * beat), W_, k % 4 ? 1 : 3)      
}
      x.fillStyle = playing && cur >= 0 && phase(cur, beat) < 120 ? '#fff' : '#ffd23f';
      x.fillRect(0, line - 2, W_, playing && phase(cur, beat) < 120 ? 7 : 3);
      for (let d = 0; d < 4; d++) {
        x.globalAlpha = .35;
        arrow(x, (d + .5) * lw, line, Math.min(52, lw * .65), d, false);
        x.globalAlpha = 1      
}
      for (const o of L) {
        if (!mine(o)) continue;
        const d = o.d % 4, h = Object.values(press).find(q => q.o === o), l = h ? Math.max(0, cur - o.t) : o.l || 0;
        if (Y(o.t + l) < -30 || Y(o.t) > H_ + 30) continue;
        const cx = (d + .5) * lw;
        if (l) {
          x.fillStyle = COL[d] + '99';
          x.fillRect(cx - 8, Y(o.t), 16, l * v)        
}
        arrow(x, cx, Y(o.t), Math.min(48, lw * .6), d, true)
      }
      info.textContent = `${who.name} · ${(Math.max(0, cur) / 1000).toFixed(1)} s`;
      toggle.textContent = playing ? '⏸ Pausa' : '▶ Seguir';
      help.textContent = playing ? 'Toca al ritmo. Desliza a otra flecha para doble; deja el dedo para larga.' : 'En pausa: desliza para moverte, toca una nota para borrarla.';
      if (!playing) releaseAll()
    };
  cur = -1500;
  start();
  paint()
}


/* cada nota guarda su owner; las unificadas siguen al último cambiar_turno */
function marcarDuenos() {
  const extras = scene.list.filter(q => q.kind === 'extra');
  const turnos = events.filter(q => q.e === 'cambiar_turno').sort((a, b) => a.t - b.t);
  for (const dif of DIFS) for (const o of notes[dif] || []) {
    if (o.uni) {
      let quien = 'player';
      for (const q of turnos.filter(q => evDif(q, dif))) if (q.t <= o.t + 1) quien = q.v.quien;
      o.d = o.d % 4 + (quien === 'player' ? 0 : 4);
      if (quien.startsWith('canta-')) o.k = quien;
      else if (o.k?.startsWith('canta-')) delete o.k
    }
    const i = extras.findIndex(e => o.k === 'canta-' + e.id);
    o.owner = o.hoja || (i >= 0 ? 'custom-' + extras[i].id : o.d < 4 ? 'player' : 'opponent')
  }
}
const guardarSinDueno = save;
save = function (...a) {
  marcarDuenos();
  return guardarSinDueno.apply(this, a)
};

/* ---------- carriles extra: una hoja de 4 carriles por pestaña ---------- */
function carrilesMenu(act) {
  const L = scene.carriles || (scene.carriles = []), h = L.find(q => q.id === act) || L[0];
  const susNotas = fn => DIFS.forEach(d => notes[d].forEach(o => o.hoja === h.id && fn(o)));
  modal('Carriles extra', (box, close) => {
    el(box, 'div', 'Notas de este carril = lado del enemigo. Para que cante el extra: evento «Cambiar quién canta» (enemigo → extra).');
    const tabs = el(box, 'div', null, 'grid');
    for (const q of L) btn(tabs, q.nombre, () => carrilesMenu(q.id), q === h ? 'main' : undefined);
    if (!L.length) btn(tabs, '➕ Nuevo', () => {
      let n = 1;
      while (L.some(q => q.id === 'custom' + n)) n++;
      L.push({ id: 'custom' + n, nombre: 'Carril ' + n, quien: '' });
      saveScene();
      carrilesMenu('custom' + n)
    });
    if (h) {
      el(box, 'div', 'Nombre');
      const i = el(box, 'input');
      i.type = 'text';
      i.value = h.nombre;
      i.onchange = () => {
        h.nombre = i.value.trim() || h.nombre;
        saveScene();
        carrilesMenu(h.id)
      };
      const s = sel_(box, 'Personaje que canta', [['', '(ninguno: canta el enemigo)'],
        ...scene.list.filter(e => e.kind === 'extra').map(e => ['canta-' + e.id, e.name])], h.quien);
      s.onchange = () => {
        h.quien = s.value;
        susNotas(o => s.value ? o.k = s.value : delete o.k);
        saveScene();
        save()
      };
      btn(box, '⏺ Chartear este carril', () => {
        if (!aud.inst && !aud.voices) return say('Primero carga la música.');
        close();
        record({ base: 4, name: h.nombre, kind: h.quien, hoja: h.id })
      }, 'main');
      btn(box, '🗑 Borrar carril y sus notas', () => {
        if (!confirm('¿Borrar «' + h.nombre + '» y sus notas?')) return;
        snapshot();
        for (const d of DIFS) notes[d] = notes[d].filter(o => o.hoja !== h.id);
        L.splice(L.indexOf(h), 1);
        saveScene();
        save();
        carrilesMenu('')
      })
    }
    btn(box, 'Cerrar', close)
  }, { replace: act !== undefined })
}


/* Oculta notas del enemigo en el juego (móvil: no tapan al jugador) */
function ocultarNotasEnemigoScript(id) {
  const cls = 'OcultarEnemigo' + String(id).replace(/[^a-zA-Z0-9]/g, '');
  return `import funkin.modding.module.Module;
import funkin.play.PlayState;

class ${cls} extends Module {
  function new() { super("${id}-ocultar-enemigo"); }
  override function onUpdate(event) {
    super.onUpdate(event);
    var game = PlayState.instance;
    if (game == null || game.currentSong == null) return;
    var sid2:String = Std.string(game.currentSong.id != null ? game.currentSong.id : "");
    if (sid2 != "" && sid2 != "${id}" && sid2.indexOf("${id}") < 0 && "${id}".indexOf(sid2) < 0) return;
    var rival = game.opponentStrumline;
    if (rival == null) return;
    try {
      if (rival.notes != null && rival.notes.members != null) {
        for (n in rival.notes.members) {
          if (n != null) { n.visible = false; n.alpha = 0; }
        }
      }
    } catch (e:Dynamic) {}
  }
}
`;
}

/* botón visible en la pantalla principal */
addEventListener('load', () => {
  const b = document.createElement('button');
  b.id = 'carriles';
  b.textContent = '➕ Carriles extra';
  b.onclick = () => { stop(); carrilesMenu() };
  $('auto').after(b)
});

/* juego base: tercera línea de flechas para el carril extra */
function terceraScript(id) {
  const cls = 'Tercera' + String(id).replace(/[^a-zA-Z0-9]/g, '');
  return `import StringTools;
import flixel.FlxG;
import funkin.Conductor;
import funkin.data.notestyle.NoteStyleRegistry;
import funkin.modding.module.Module;
import funkin.play.PlayState;
import funkin.play.notes.Strumline;

class ${cls} extends Module {
  var notas:Array<Dynamic> = [];
  var linea:Strumline = null;
  var juego:PlayState = null;
  var cargar:Bool = false;

  function new() {
    super("${id}-tercera");
  }

  override function onSongLoaded(event) {
    super.onSongLoaded(event);
    if (event == null) return;
    /* id flexible: a veces el juego usa otro slug */
    var eid:String = Std.string(event.id != null ? event.id : "");
    if (eid != "" && eid != "${id}" && eid.indexOf("${id}") < 0 && "${id}".indexOf(eid) < 0) return;
    var otras:Array<Dynamic> = [];
    notas = [];
    for (n in event.notes) {
      if (n != null && n.kind != null && StringTools.startsWith(Std.string(n.kind), "tercera:"))
        notas.push(n);
      else
        otras.push(n);
    }
    event.notes = otras;
    cargar = true;
  }

  override function onUpdate(event) {
    super.onUpdate(event);
    var game = PlayState.instance;
    if (game == null) return;
    if (game.currentSong == null) return;
    var sid:String = Std.string(game.currentSong.id != null ? game.currentSong.id : "");
    if (sid != "" && sid != "${id}" && sid.indexOf("${id}") < 0 && "${id}".indexOf(sid) < 0) return;
    var rival = game.opponentStrumline;
    if (rival == null || game.currentStage == null) return;
    if (juego != game) {
      juego = game;
      linea = null;
    }
    if (linea == null) {
      var estilo = rival.noteStyle != null ? rival.noteStyle : NoteStyleRegistry.instance.fetchEntry("funkin");
      linea = new Strumline(estilo, false, rival.scrollSpeed);
      linea.scale.set(rival.scale.x, rival.scale.y);
      linea.updateHitbox();
      /* Misma zona que las flechas del enemigo (arriba-izquierda en móvil) */
      linea.x = rival.x;
      linea.y = rival.y;
      linea.cameras = [game.camHUD];
      linea.zIndex = rival.zIndex;
      /* Misma zona que el enemigo; casi invisibles para no tapar al jugador */
      linea.visible = true;
      linea.alpha = 0.001;
      game.add(linea);
      cargar = true;
    }
    /* También ocultar las del enemigo (notas + receptores) */
    try {
      rival.visible = true;
      rival.alpha = 1;
      if (rival.notes != null && rival.notes.members != null) {
        for (rn in rival.notes.members) {
          if (rn != null) { rn.visible = false; rn.alpha = 0; }
        }
      }
      /* receptores del rival: transparentes pero siguen “tocando” */
      try {
        for (i in 0...4) {
          var r = rival.getByIndex != null ? rival.getByIndex(i) : null;
          if (r != null) { r.alpha = 0.15; }
        }
      } catch (eHide:Dynamic) {}
    } catch (eR:Dynamic) {}
    if (cargar) {
      linea.clean();
      linea.applyNoteData(notas);
      cargar = false;
    }
    if (linea.notes == null || linea.notes.members == null) return;
    for (note in linea.notes.members) {
      if (note == null || !note.alive || note.hasBeenHit) continue;
      note.visible = false;
      note.alpha = 0;
      if (Conductor.instance == null || Conductor.instance.songPosition < note.strumTime) continue;
      var dir:Int = 0;
      try { dir = note.noteData.data % 4; } catch (e:Dynamic) { dir = 0; }
      var nombre:String = "";
      try {
        if (note.noteData != null && note.noteData.kind != null)
          nombre = Std.string(note.noteData.kind).substr(8);
      } catch (e:Dynamic) { nombre = ""; }
      var quien = null;
      if (nombre != null && nombre != "") {
        try { quien = game.currentStage.getNamedProp(nombre); } catch (e:Dynamic) { quien = null; }
      }
      if (quien != null) {
        try {
          quien.playAnimation(["singLEFT", "singDOWN", "singUP", "singRIGHT"][dir], true);
        } catch (e:Dynamic) {}
      }
      try {
        linea.playConfirm(dir);
        linea.hitNote(note);
      } catch (e:Dynamic) {}
    }
  }
}
`;
}
