function camEvents(flechas = notes[source()], lista = evAqui()) {
  const base_ = lista.filter(q => !q.e.startsWith('Ch') && q.e !== 'cambiar_turno');
  if (base_.some(q => q.e === 'FocusCamera')) return base_.map(q => q.e === 'ScrollSpeed' ? { ...q, v: { ...q.v, absolute: true } } : q);
  const out = base_.map(q => q.e === 'ScrollSpeed' ? { ...q, v: { ...q.v, absolute: true } } : q);
  let prev = null;
  for (const o of [...flechas].sort((a, b) => a.t - b.t)) {
    const who = o.d < 4 ? 0 : 1;
    if (who !== prev) {
      out.push({ t: o.t, e: 'FocusCamera', v: { char: who } });
      prev = who    
}  
}
  return out.sort((a, b) => a.t - b.t)
}

let evF = '';
function eventList() {
  stop();
  full('Eventos de la canción', (box, close) => {
    const at = inp_(box, 'En qué segundo', 'number', sec_(evT));
    at.onchange = () => { evT = Math.max(0, +at.value * 1000 || 0); eventList() };
    btn(box, '➕ Agregar evento', () => eventAdd(), 'main');
    if (typeof plantillasMenu === 'function') btn(box, '📑 Plantillas de eventos', () => plantillasMenu());
    const help = el(box, 'details');
    el(help, 'summary', 'Cómo funciona').style.padding = '14px 0';
    el(help, 'div', 'Elige el segundo y toca Agregar. El evento pasa en ese momento de la canción. Toca Probar para verlo. Las plantillas guardan grupos de eventos para otros mods.');
    const vistas = el(box, 'div', null, 'grid');
    for (const [k, n] of [['linea', '↕ Arrastrar'], ['lista', '☰ Lista']]) btn(vistas, (evVista === k ? '✔ ' : '') + n, () => { evVista = k; eventList() });
    const f = el(box, 'div', null, 'grid'), cats = evCats();
    const fs = sel_(f, 'Mostrar', [['', 'Todos'], ...Object.keys(cats).map(c => [c, c])], evF);
    fs.onchange = () => { evF = fs.value; eventList() };
    const list = evAqui().sort((a, b) => a.t - b.t).filter(q => !evF || cats[evF]?.includes(q.e));
    el(box, 'b', `Eventos en ${ES[difAct()]}: ${list.length}`);
    if (evVista === 'linea') eventLine(box, list);
    else for (const q of list) {
      el(box, 'b', `${sec_(q.t)} s · ${evName(q)}`);
      const g = el(box, 'div', null, 'grid');
      btn(g, '✏ Editar', () => eventEdit(q));
      if (EV[q.e]) btn(g, '⧉ Duplicar', () => eventEdit({ t: evT, e: q.e, v: { ...q.v } }, true));
      btn(g, '▶ Probar', () => probar(q.t));
      let seguro = false;
      const d = btn(g, '🗑 Borrar', () => {
        if (!seguro) { seguro = true; d.textContent = '¿Seguro?'; return }
        evPoner(q, null); save(); eventList()
      });
    }
    btn(box, '▶ Probar desde este segundo', () => probar(evT), 'main');
    btn(box, 'Cerrar', close)
  })
}
function eventAdd(cat) {
  full(cat || '¿Qué quieres agregar?', box => {
    if (!cat) for (const c in evCats()) btn(box, c, () => eventAdd(c));
    else for (const k of evCats()[cat]) if (EV[k]) {
      btn(box, EV[k][0], () => eventEdit({ t: evT, e: k, v: {} }, true));
      el(box, 'div', EVINFO[k] || '')
    }
    btn(box, 'Volver', cat ? () => eventAdd() : eventList)
  })
}

function eventEdit(q, isNew) {
  const def = EV[q.e];
  if (!def) return modal(q.e, box => {
    btn(box, '🗑 Borrar', () => {
      events.splice(events.indexOf(q), 1);
      save();
      eventList()    
});
    btn(box, 'Volver', eventList)
  });
  if (typeof q.v === 'number') q.v = { char: q.v };
  const propia = ['FocusCamera', 'ZoomCamera'].includes(q.e) && q.v && Object.keys(q.v).length > 0 && !['linear', 'INSTANT', 'cubeInOut', 'quadInOut', 'sineInOut', 'cubeOut', 'expoOut'].includes(q.v.ease);
  full(def[0], box => {
    const at = q.e === 'ChVida' ? { value: sec_(q.t) } : inp_(box, 'Segundo', 'number', sec_(q.t)), get = [];
    for (const [k, label, type, d, opts] of def[1]) {
      let c;
      const old = q.v?.[k];
      if (k === 'ease' && propia) c = sel_(box, label, [...opts, ['_def', 'Por defecto (la del chart importado)']], '_def');
      else if (type === 'sel') c = sel_(box, label, opts, String(old ?? d));
      else if (type === 'charfrom' || type === 'charto') {
        const chars = scene.list.filter(isChar);
        const optsC = chars.map(e => [e.uid, e.kind === 'extra' ? (e.name || e.id || 'Extra') : (LABEL[e.kind] || e.kind)]);
        if (type === 'charto') {
          /* no listar el mismo que "quien" si ya hay valor */
        }
        c = sel_(box, label, optsC.length ? optsC : [['', 'Sin personajes']], String(old ?? (optsC[0] && optsC[0][0]) ?? d));
        if (!optsC.length) el(box, 'div', 'Importa personajes a la escena primero.');
      }
      else if (type === 'anim' || type === 'prop') {
        const
          names = type === 'prop' ? scene.list.filter(e => e.kind === 'prop' || e.kind === 'extra').map(e => e.id) : [...new Set(scene.list.filter(isChar).flatMap(e => media.get(e.uid)?.anims.map(a => a.name) || []).concat('hey', 'dodge', 'attack'))];
        c = sel_(box, label, names.map(n => [n, n]), old ?? names[0]);
        if (!names.length) el(box, 'div', 'Primero importa un objeto.');
      }
      else c = inp_(box, label, type === 'txt' ? 'text' : type === 'color' ? 'color' : 'number', old == null ? d : type === 'sec' ? +(old * 15 / bpm()).toFixed(2) : old);
      get.push([k, type, c]);
    }
    const donde = sel_(box, 'Este cambio vale para', [['1', 'Todas las dificultades'], ['0', 'Solo ' + ES[difAct()]]], isNew ? '1' : '0');
    const msg = el(box, 'div', '');
    btn(box, '💾 Guardar', () => {
      const v = {};
      /* defMap: valor por defecto de cada campo del tipo de evento */
      const defMap = Object.fromEntries((def[1] || []).map(f => [f[0], f[3]]));
      for (const [k, type, c] of get) {
        let raw = c && c.value != null ? String(c.value) : '';
        if (raw === '' || raw === 'undefined' || raw === 'null') {
          /* no bloquear: usar default o valor anterior */
          const fallback = q.v?.[k] != null ? q.v[k] : defMap[k];
          if (fallback === undefined || fallback === null || fallback === '') {
            if (type === 'anim' || type === 'prop' || type === 'charfrom' || type === 'charto') {
              return msg.textContent = 'Elige un valor en «' + k + '».';
            }
            continue;
          }
          raw = String(fallback);
        }
        if (type === 'num') v[k] = +raw;
        else if (type === 'sec') v[k] = +((+raw) * bpm() / 15).toFixed(2);
        else if (type === 'sel' && (raw === 'true' || raw === 'false')) v[k] = raw === 'true';
        else v[k] = raw;
      }
      if ('char' in v && v.char !== '' && v.char != null) v.char = +v.char;
      /* Solo tocar ease al elegir “por defecto del chart”; no borrar duration */
      if (v.ease === '_def' || v.ease === '_chart') {
        if (q.v && q.v.ease != null) v.ease = q.v.ease;
        else v.ease = 'linear';
        if (q.v && q.v.easeDir) v.easeDir = q.v.easeDir;
        if (v.duration == null && q.v && q.v.duration != null) v.duration = q.v.duration;
      }
      if (q.e === 'PlayAnimation') v.force = true;
      if (q.e === 'ZoomCamera') v.mode = 'stage';
      if (q.e === 'ScrollSpeed') {
        v.strumline = 'both';
        v.absolute = true;
        v.ease = 'linear';
      }
      if (q._sndKey) v.sndKey = q._sndKey;
      const o = { t: q.e === 'IntroAnim' ? 0 : Math.max(0, +at.value * 1000 || 0), e: q.e, v };
      if (isNew) events.push(donde.value === '1' ? o : { ...o, d: [difAct()] });
      else evPoner(q, o, donde.value === '1');
      events.sort((a, b) => a.t - b.t);
      evT = o.t;
      save();
      say('Evento guardado');
      eventList();
    }, 'main');
    if (q.e === 'ChSound') {
      el(box, 'div', 'El sonido suena en el segundo del evento. Importa un .ogg / .mp3:');
      fileIn(box, '🔊 Archivo de sonido', async f => {
        const key = 'ev-snd-' + (q.t || Date.now());
        await dbPut(key, f);
        q._sndKey = key;
        say('Sonido guardado para este evento.');
      });
    }
    if (q.e === 'IntroAnim') {
      el(box, 'div', 'Se reproduce ANTES del 3-2-1. El juego espera los segundos que indiques y luego empieza el conteo.');
      fileIn(box, 'Sonido o canción de intro (.ogg / .mp3, opcional)', async f => {
        await dbPut('intro-snd-' + mod.cur, f);
        say('Sonido de intro guardado. Marca «Sí» en el campo de sonido al guardar.');
      });
      btn(box, 'Quitar sonido de intro', async () => {
        await dbPut('intro-snd-' + mod.cur, null);
        say('Sonido de intro quitado');
      });
    }
    if (!isNew) btn(box, '🗑 Borrar este evento', () => {
      evPoner(q, null, donde.value === '1');
      save();
      eventList()    
});
    btn(box, 'Cancelar', eventList)
  })
}

function camNow() {
  let x = 0, y = 0, z = 1, ang = 0, sx = 0, sy = 0, rate = 0, pow = 1;
  for (const q of past()) {
    const v = q.v || {}, age = (cur - q.t) / 1000;
    const
      lerp = (a, b, d) => a + (b - a) * (d > 0 ? 1 - (1 - Math.min(1, age / d)) ** 3 : 1),
      steps = v.ease === 'INSTANT' ? 0 : (v.duration || 0) * 15 / bpm();
    if (q.e === 'FocusCamera') {
      const f = typeof v === 'number' ? { char: v } : v, p = ent(['bf', 'dad', 'gf'][+(f.char ?? 0)]);
      let tx = +f.x || 0, ty = +f.y || 0;
      if (p) {
        const [px, py, pw, ph] = rect(p), [ox, oy] = p.camOff || CAM_DEF[p.kind] || [0, 0];
        tx += px + pw / 2 + ox - 640; ty += py + ph / 2 + oy - 360
      }
      const s = !v.ease || v.ease === 'CLASSIC' ? .8 : steps;
      x = lerp(x, tx, s);
      y = lerp(y, ty, s)
    }
    if (q.e === 'ZoomCamera') z = lerp(z, v.zoom, steps);
    if (q.e === 'SetCameraBop') {
      rate = v.rate;
      pow = v.intensity    
}
    if (q.e === 'ChAngle') {
      if (!v.mode || v.mode === 'suave') ang = lerp(ang, v.angle, v.dur); else {
        const c = v.every || .25, n = Math.floor(age / c);
        ang = age >= v.dur ? 0 : v.mode === 'vaiven' ? v.angle * Math.sin(Math.PI * age / c) : v.angle * (Math.sin((n + 1) * 12.9898) * 43758.5453 % 1)
      }
    }
    if (q.e === 'ChShake' && playing && age < v.dur) {
      sx = (Math.random() - .5) * v.power * 8;
      sy = (Math.random() - .5) * v.power * 8    
}
  }
  if (playing && rate > 0 && cur > 0) z += .015 * pow * Math.max(0, 1 - phase(cur, rate * 60000 / bpm()) / 300);
  return { x: sx - x * z, y: sy - y * z, z, ang }
}

function desp(tipo, quien) {
  let x = 0, y = 0;
  if (!editing) for (const q of past()) {
    const v = q.v || {};
    if (q.e !== tipo || (tipo === 'ChMove' ? v.name !== quien : v.who !== '2' && v.who !== quien)) continue;
    const p = v.dur > 0 ? Math.min(1, (cur - q.t) / 1000 / v.dur) : 1;
    x += (v.x - x) * p;
    y += (v.y - y) * p
  }
  return [x, y]
}
/* Cambio de cantante: nadie desaparece. Si bf y dad se cambian entre sí, intercambian cuerpos. */
function cantoresAhora() {
  const s = { bf: ent('bf')?.uid, dad: ent('dad')?.uid };
  for (const q of past()) {
    if (q.e !== 'ChChangeChar') continue;
    const { quien, por } = q.v || {};
    const lado = Object.keys(s).find(k => s[k] === quien);
    if (!lado || !byId(por)) continue;
    const otro = Object.keys(s).find(k => s[k] === por);
    if (otro) s[otro] = quien;
    s[lado] = por;
  }
  return s;
}
const movido = e => {
  const [dx, dy] = desp('ChMove', e.id), s = cantoresAhora(), bf = ent('bf'), dad = ent('dad');
  const r = { ...e, x: e.x + dx, y: e.y + dy };
  const principal = e.kind === 'bf' || e.kind === 'dad';
  const lado = ['bf', 'dad'].find(k => s[k] === e.uid);
  if (lado) r.voz = lado; else if (principal) r.voz = 'nadie';
  if (principal && bf && dad && s.bf === dad.uid && s.dad === bf.uid) {
    const o = e.kind === 'bf' ? dad : bf;
    r.x = o.x + dx; r.y = o.y + dy; r.flip = !e.flip;
  }
  return r;
};
function seguimiento(e) {
  let eje = null;
  for (const q of past()) if (q.e === 'ChFollow' && q.v.name === e.id) eje = q.v.eje === 'no' ? null : q.v.eje;
  return eje;
}

const salida = (v, age) => v.out > 0 ? Math.max(0, Math.min(1, (v.dur - age) / v.out)) : 1;
function overlays(c) {
  let fila = 0;
  for (const q of past()) {
    const v = q.v || {}, age = (cur - q.t) / 1000;
    if (q.e === 'ChFlash' && age < v.dur) {
      c.globalAlpha = 1 - age / v.dur;
      c.fillStyle = v.color;
      c.fillRect(-OX, -OT, SW / K, SH / K)    
}
    if (q.e === 'ChIntro' && age < v.dur) {
      const p = Math.min(1, age / .3), k = v.in === 'zoom' ? 1.8 - .8 * p : 1;
      c.save();
      c.globalAlpha = (v.in === 'fade' ? p : 1) * salida(v, age);
      c.translate(640, +v.y - (v.in === 'drop' ? 80 * (1 - p) : 0));
      c.scale(k, k);
      c.font = `bold ${v.size}px system-ui`;
      c.textAlign = 'center';
      c.lineWidth = 8;
      c.strokeStyle = v.line;
      c.fillStyle = v.color;
      c.strokeText(v.text, 0, 0, 1200);
      c.fillText(v.text, 0, 0, 1200);
      c.restore()
    }
    if (q.e === 'ChText' && age < v.dur) {
      c.globalAlpha = salida(v, age);
      c.font = `bold ${v.size}px system-ui`;
      c.textAlign = 'center';
      c.lineWidth = 6;
      c.strokeStyle = '#000';
      c.fillStyle = v.color;
      const ty = +v.y + fila++ * v.size * 1.15;
      c.strokeText(v.text, 640, ty, 1200);
      c.fillText(v.text, 640, ty, 1200)
    }
  }
  const f = past().filter(q => q.e === 'ChFade' || q.e === 'FadeOut' || q.e === 'FadeIn').pop();
  if (f) {
    const p = Math.min(1, (cur - f.t) / 1000 / (f.v.dur || .01));
    const out = f.e === 'FadeOut' || (f.e === 'ChFade' && f.v.mode === 'out');
    c.globalAlpha = out ? p : 1 - p;
    c.fillStyle = f.v.color || '#000';
    c.fillRect(-OX, -OT, SW / K, SH / K)
  }
  const vhs = [...past()].reverse().find(q => q.e === 'ChVhs');
  if (vhs) {
    const age = (cur - vhs.t) / 1000, dur = +vhs.v.dur || 0;
    if (!dur || age < dur) {
      const inten = Math.min(1, Math.max(0.05, +vhs.v.inten || .45));
      c.save();
      c.globalAlpha = inten * 0.55;
      c.fillStyle = vhs.v.color || '#88ff88';
      c.fillRect(-OX, -OT, SW / K, SH / K);
      c.globalAlpha = inten * 0.35;
      c.fillStyle = '#000';
      for (let y = -OT; y < SH / K; y += 6) c.fillRect(-OX, y, SW / K, 2);
      c.globalAlpha = inten * 0.2;
      for (let i = 0; i < 30; i++) c.fillRect(-OX + Math.random() * (SW / K), -OT + Math.random() * (SH / K), 3 + Math.random() * 10, 1);
      c.restore();
      dirty = true;
    }
  }
  for (const q of past()) {
    if (q.e !== 'PropAnim') continue;
    const e = scene.list.find(o => o.id === q.v.name || o.uid === q.v.name || o.name === q.v.name);
    if (!e) continue;
    const defOn = e.animOn !== false;
    if (q.v.action === 'on') propAnimRun[e.uid] = true;
    else if (q.v.action === 'off') propAnimRun[e.uid] = false;
    else propAnimRun[e.uid] = !defOn;
  }
  c.globalAlpha = 1;
  if (pop && cur - pop.at < 600 && cur >= pop.at) {
    const img = hudImg[pop.key];
    if (img) {
      const k = 200 / Math.max(200, img.width);
      c.drawImage(img, 640 - img.width * k / 2, 200, img.width * k, img.height * k)
    }
    const d = String(pop.combo).padStart(3, '0');
    [...d].forEach((n, i) => {
      const im = hudImg['num' + n];
      if (im) {
        const k = 60 / im.height;
        c.drawImage(im, 570 + i * 50, 330, im.width * k, 60)      
}    
})
  }
}

/* Animación antes del 3-2-1 (Tricky saliendo, etc.): cancela el conteo, reproduce anim+sonido, espera y arranca */
async function introAnimExport(add, sn) {
  const q = events.find(e => e.e === 'IntroAnim');
  if (!q) return;
  const v = q.v || {};
  const target = v.target || 'dad';
  const anim = (v.anim || 'idle').replace(/"/g, '');
  const dur = Math.max(0.1, +v.dur || 3);
  let haySnd = false;
  if (v.snd === '1' || v.snd === 1) {
    const f = await dbGet('intro-snd-' + mod.cur);
    if (f) {
      haySnd = true;
      const buf = f.blob ? await f.blob.arrayBuffer() : await f.arrayBuffer?.() || f;
      const ext = /\.mp3$/i.test(f.name || '') ? 'mp3' : 'ogg';
      add(`sounds/${sn}-intro.${ext}`, new Uint8Array(buf instanceof ArrayBuffer ? buf : await new Response(buf).arrayBuffer()));
    }
  }
  const cls = 'Intro' + sn.replace(/[^a-z0-9]/g, '');
  add(`scripts/${sn}-intro.hxc`, enc(`import flixel.FlxG;
import flixel.util.FlxTimer;
import funkin.Paths;
import funkin.modding.module.Module;
import funkin.play.PlayState;
import funkin.play.character.BaseCharacter;

class ${cls} extends Module {
  var visto = null;
  function new() { super("${sn}-intro"); }
  function esta() {
    var g = PlayState.instance;
    return g != null && g.currentSong != null && g.currentSong.id == "${sn}";
  }
  override function onCountdownStart(event) {
    super.onCountdownStart(event);
    if (!esta() || visto == PlayState.instance) return;
    visto = PlayState.instance;
    event.cancel();
    var game = PlayState.instance;
    var quien:BaseCharacter = null;
    try {
      if ("${target}" == "bf" || "${target}" == "boyfriend") quien = game.currentStage.getBoyfriend();
      else if ("${target}" == "gf" || "${target}" == "girlfriend") quien = game.currentStage.getGirlfriend();
      else if ("${target}" == "dad" || "${target}" == "opponent") quien = game.currentStage.getDad();
      else quien = cast game.currentStage.getNamedProp("${target}");
    } catch (e:Dynamic) {}
    if (quien == null) quien = game.currentStage.getDad();
    if (quien != null) quien.playAnimation("${anim}", true);
    ${haySnd ? `try { FlxG.sound.play(Paths.sound("${sn}-intro")); } catch (e:Dynamic) { try { FlxG.sound.playMusic(Paths.music("${sn}-intro"), 1, false); } catch (e2:Dynamic) {} }` : ''}
    new FlxTimer().start(${dur}, function(_) {
      if (PlayState.instance != null) PlayState.instance.startCountdown();
    });
  }
}
`));
}

function eventScript(sn) {
  const list = events.filter(q => (q.e.startsWith('Ch') || q.e === 'FadeIn' || q.e === 'FadeOut' || q.e === 'PropAnim' || q.e === 'ChVideoBg') && q.e !== 'ChVida' && q.e !== 'IntroAnim');
  if (!list.length) return null;
  const col = h => {
    const s = String(h || '#000000').replace('#', '');
    return '0xFF' + (s.length === 6 ? s : '000000').toUpperCase();
  };
  const
    code = {
      ChShake: v => `FlxG.camera.shake(${v.power * .002}, ${v.dur});`,
      ChFlash: v => `game.camHUD.flash(${col(v.color)}, ${v.dur});`,
      ChText: v => `texto(${JSON.stringify(v.text).replace(/\$/g, '')}, ${col(v.color)}, ${v.size}, ${v.y}, ${v.dur}, ${v.out || 0});`,
      ChFade: v => `FlxG.camera.fade(${col(v.color || '#000000')}, ${v.dur}, ${v.mode === 'in'}, null, true);`,
      FadeOut: v => `FlxG.camera.fade(${col(v.color || '#000000')}, ${+(v.dur) || 1}, false, null, true);`,
      FadeIn: v => `FlxG.camera.fade(${col(v.color || '#000000')}, ${+(v.dur) || 1}, true, null, true);`,
      ChAngle: v => v.mode && v.mode !== 'suave' ? `mecer(${v.angle}, ${v.dur}, ${Math.max(.05, v.every || .25)}, ${v.mode === 'erratico'});` : `FlxTween.tween(FlxG.camera, {angle: ${v.angle}}, ${v.dur || .01});`,
      ChProp: v => `var p = objeto(game, ${JSON.stringify(v.name)}); if (p != null) p.visible = ${v.show === '1'};`,
      PropAnim: v => {
        const act = v.action || 'auto';
        if (act === 'on') return `var p = objeto(game, ${JSON.stringify(v.name)}); if (p != null && p.animation != null) { p.animation.resume(); try { p.animation.play(p.animation.name, true); } catch(e:Dynamic){} }`;
        if (act === 'off') return `var p = objeto(game, ${JSON.stringify(v.name)}); if (p != null && p.animation != null) p.animation.pause();`;
        return `var p = objeto(game, ${JSON.stringify(v.name)}); if (p != null && p.animation != null) { if (p.animation.paused) { p.animation.resume(); } else p.animation.pause(); }`;
      },
      ChVhs: v => `vhs(${col(v.color || '#88ff88')}, ${+(v.inten) || .45}, ${+(v.dur) || 2});`,
      ChSound: v => `try { funkin.audio.FunkinSound.playOnce(funkin.Paths.sound(${JSON.stringify(v.file || 'sfx')})); } catch(e:Dynamic) {}`,
      ChFollow: v => `var p = objeto(game, ${JSON.stringify(v.name)}); if (p != null) { ${v.eje === 'xy' ? 'p.cameras = [game.camHUD]; p.scrollFactor.set(0, 0); if (p.width >= 1200) { p.setGraphicSize(FlxG.width, FlxG.height); p.updateHitbox(); p.setPosition(0, 0); } else { p.x += (FlxG.width - 1280) / 2; p.y += (FlxG.height - 720) / 2 - 230; }' : `p.cameras = [game.camGame]; p.scrollFactor.set(${v.eje === 'x' ? 0 : 1}, ${v.eje === 'y' ? 0 : 1});`} }`,
      ChMove: v => `mover(game, ${JSON.stringify(v.name)}, ${v.x}, ${v.y}, ${v.dur || .01});`,
      ChArrow: v => `flechas(game, ${v.who}, ${v.x}, ${v.y}, ${v.dur || .01});`,
      ChIntro: v => `intro(${JSON.stringify(v.text)}, ${col(v.color)}, ${col(v.line)}, ${v.size}, ${v.y}, ${v.dur}, "${v.in}", ${v.out || 0});`,
      ChChangeChar: v => {
        const quien = JSON.stringify(v.quien || 'dad');
        const por = JSON.stringify(v.por || '');
        return `cambiarCanta(game, ${quien}, ${por});`;
      },
      ChVideoBg: v => {
        const on = v.on !== '0' && v.on !== false;
        return `game._modlabVideoBg = ${on}; videoFondo(game, ${on});`;
      }
};
  return `import flixel.FlxG;
import flixel.text.FlxText;
import flixel.tweens.FlxTween;
import flixel.util.FlxTimer;
import funkin.Conductor;
import funkin.modding.module.Module;
import funkin.play.PlayState;

class Eventos${sn.replace(/[^a-z0-9]/g, '')} extends Module {
  var i = 0;
  var antes = 0.0;
  var juego = null;
  var lineas = [];
  var objetos = [];
  var textos = [];
  var tiempos = [${list.map(q => Math.round(q.t)).join(', ')}];
  var previos = [${list.map(q => q.t <= 50 && ['ChFollow', 'ChProp', 'ChMove', 'ChArrow', 'ChAngle'].includes(q.e)).join(', ')}];
  function new() { super("${sn}-eventos"); }
  override function onUpdate(event) {
    super.onUpdate(event);
    var game = PlayState.instance;
    if (game == null || game.currentSong == null || game.currentSong.id != "${sn}") return;
    if (game.currentStage == null || game.playerStrumline == null || game.opponentStrumline == null) return;
    var ahora = Conductor.instance.songPosition;
    var iniciar = false;
    if (juego != game) {
      iniciar = true;
      juego = game; i = 0; antes = ahora; objetos = []; textos = [];
      lineas = [game.playerStrumline.x, game.playerStrumline.y, game.opponentStrumline.x, game.opponentStrumline.y];
    }
    if (ahora < antes) { i = 0; FlxG.camera.angle = 0; restaurar(game); iniciar = true; }
    antes = ahora;
    // lo puesto al inicio se aplica antes de la cuenta regresiva
    if (iniciar) for (n in 0...tiempos.length) if (previos[n]) hacer(n, game);
    while (i < tiempos.length && tiempos[i] <= ahora) { if (!previos[i]) hacer(i, game); i++; }
  }
  override function onNoteHit(event) {
    super.onNoteHit(event);
    try {
      var game = PlayState.instance;
      if (game == null || game._modlabCanta == null) return;
      var dir:Int = 0;
      try { dir = event.note.noteData.data % 4; } catch (e:Dynamic) { dir = 0; }
      /* solo notas del enemigo (carril rival) */
      var must = true;
      try { must = event.note.noteData.getMustHitNote(); } catch (e2:Dynamic) {
        try { must = event.note.mustPress; } catch (e3:Dynamic) { must = true; }
      }
      if (must) return;
      game._modlabCanta.playAnimation(["singLEFT", "singDOWN", "singUP", "singRIGHT"][dir], true);
    } catch (e:Dynamic) {}
  }
  function hacer(n, game) {

    switch (n) {
${list.map((q, i) => `      case ${i}: ${q.d ? `if (${JSON.stringify(q.d)}.indexOf(game.currentDifficulty) >= 0) ` : ''}{ ${code[q.e]?.(q.v) || ''} }`).join('\n')}
    }
  }
  function cambiarCanta(game, quienId, porId) {
    /* Extra canta en el carril del enemigo: oculta "quien" y el prop "por" recibe las poses */
    try {
      var dad = game.currentStage.getDad();
      var bf = game.currentStage.getBoyfriend();
      var gf = game.currentStage.getGirlfriend();
      var orig = null;
      if (quienId == "dad" || quienId == "opponent") orig = dad;
      else if (quienId == "bf" || quienId == "boyfriend") orig = bf;
      else if (quienId == "gf" || quienId == "girlfriend") orig = gf;
      else orig = game.currentStage.getNamedProp(quienId);
      var neu = game.currentStage.getNamedProp(porId);
      if (neu == null && porId != null && porId != "") {
        try { neu = game.currentStage.getNamedProp(porId); } catch (e:Dynamic) {}
      }
      if (orig != null) { orig.visible = false; }
      if (neu != null) {
        neu.visible = true;
        /* colocar al extra en el sitio del enemigo si es swap de dad */
        if (orig != null) {
          try { neu.x = orig.x; neu.y = orig.y; } catch (e2:Dynamic) {}
        }
        game._modlabCanta = neu;
      } else {
        game._modlabCanta = null;
        if (orig != null) orig.visible = true;
      }
    } catch (e:Dynamic) {}
  }
  function videoFondo(game, on) {
    try {
      if (!on) {
        if (game._modlabVid != null) {
          try { game._modlabVid.visible = false; } catch (e:Dynamic) {}
        }
        /* mostrar personajes de nuevo */
        try {
          var st = game.currentStage;
          if (st.getDad() != null) st.getDad().visible = true;
          if (st.getBoyfriend() != null) st.getBoyfriend().visible = true;
          if (st.getGirlfriend() != null) st.getGirlfriend().visible = true;
        } catch (e2:Dynamic) {}
        return;
      }
      /* ocultar personajes: solo video + HUD (flechas, barra, iconos) */
      try {
        var st2 = game.currentStage;
        if (st2.getDad() != null) st2.getDad().visible = false;
        if (st2.getBoyfriend() != null) st2.getBoyfriend().visible = false;
        if (st2.getGirlfriend() != null) st2.getGirlfriend().visible = false;
        /* props de escenario */
        try {
          for (p in st2.getAllNamedProps()) { if (p != null) p.visible = false; }
        } catch (e3:Dynamic) {}
      } catch (e4:Dynamic) {}
    } catch (e:Dynamic) {}
  }
  function objeto(game, nombre) {

    var p = game.currentStage.getNamedProp(nombre);
    if (p != null) objetos.push([p, p.x, p.y, p.visible]);
    return p;
  }
  function mover(game, nombre, dx, dy, dur) {
    var p = game.currentStage.getNamedProp(nombre);
    if (p == null) return;
    var base = null;
    for (o in objetos) if (o[0] == p && base == null) base = o;
    if (base == null) { base = [p, p.x, p.y, p.visible]; objetos.push(base); }
    FlxTween.tween(p, {x: base[1] + dx, y: base[2] + dy}, dur);
  }
  function flechas(game, quien, dx, dy, dur) {
    if (quien != 1) FlxTween.tween(game.playerStrumline, {x: lineas[0] + dx, y: lineas[1] + dy}, dur);
    if (quien != 0) FlxTween.tween(game.opponentStrumline, {x: lineas[2] + dx, y: lineas[3] + dy}, dur);
  }
  function mecer(g, dur, cada, errat) {
    new FlxTimer().start(cada, function(t) {
      var a = t.loopsLeft == 0 ? 0 : (errat ? FlxG.random.float(-g, g) : (t.elapsedLoops % 2 == 0 ? -g : g));
      FlxTween.tween(FlxG.camera, {angle: a}, cada * 0.9);
    }, Std.int(Math.max(1, dur / cada)));
  }
  function restaurar(game) {
    FlxTween.cancelTweensOf(game.playerStrumline);
    FlxTween.cancelTweensOf(game.opponentStrumline);
    game.playerStrumline.setPosition(lineas[0], lineas[1]);
    game.opponentStrumline.setPosition(lineas[2], lineas[3]);
    var n = objetos.length;
    while (n > 0) { n--; var o = objetos[n]; FlxTween.cancelTweensOf(o[0]); o[0].setPosition(o[1], o[2]); o[0].visible = o[3]; }
    for (x in textos) x.visible = false;
    textos = [];
  }
  function intro(t, color, borde, tam, y, dur, entra, sale) {
    var sombra = letra(t, borde, tam, 4, y - tam / 2 + 4);
    var frente = letra(t, color, tam, 0, y - tam / 2);
    for (x in [sombra, frente]) {
      if (entra == "fade") { x.alpha = 0; FlxTween.tween(x, {alpha: 1}, 0.3); }
      if (entra == "drop") { var fin = x.y; x.y = fin - 80; FlxTween.tween(x, {y: fin}, 0.3); }
      if (entra == "zoom") { x.scale.set(1.8, 1.8); FlxTween.tween(x.scale, {x: 1, y: 1}, 0.3); }
    }
    salir(sombra, dur, sale);
    salir(frente, dur, sale);
  }
  function letra(t, color, tam, px, py) {
    var x = new FlxText(px, py, FlxG.width, t, tam);
    x.setFormat(null, tam, color, "center");
    x.cameras = [PlayState.instance.camHUD];
    PlayState.instance.add(x);
    textos.push(x);
    return x;
  }
  function salir(x, dur, sale) {
    var fin = function(_) { x.visible = false; };
    if (sale <= 0) new FlxTimer().start(dur, fin);
    else new FlxTimer().start(Math.max(0.01, dur - sale), function(_) { FlxTween.tween(x, {alpha: 0}, Math.min(sale, dur), {onComplete: fin}); });
  }
  function texto(t, color, tam, y, dur, sale) {
    var x = new FlxText(0, y - tam / 2, FlxG.width, t, tam);
    x.setFormat(null, tam, color, "center");
    x.cameras = [PlayState.instance.camHUD];
    PlayState.instance.add(x);
    textos.push(x);
    salir(x, dur, sale);
  }
  function vhs(color, inten, dur) {
    var s = new flixel.FlxSprite();
    s.makeGraphic(FlxG.width, FlxG.height, color);
    s.alpha = Math.max(0.05, Math.min(1, inten)) * 0.55;
    s.cameras = [PlayState.instance.camHUD];
    s.scrollFactor.set(0, 0);
    PlayState.instance.add(s);
    textos.push(s);
    if (dur > 0) new FlxTimer().start(dur, function(_) { s.visible = false; s.kill(); });
  }
}
`
}

async function drawText(t, o) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = `900 ${o.size}px ${o.font}`;
  x.font = font;
  c.width = Math.ceil(x.measureText(t).width + o.size * .6);
  c.height = Math.ceil(o.size * 1.4);
  x.font = font;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.lineWidth = o.size * .18;
  x.strokeStyle = o.line;
  x.fillStyle = o.fill;
  x.strokeText(t, c.width / 2, c.height / 2);
  x.fillText(t, c.width / 2, c.height / 2);
  return cvBlob(c)
}

let evVista = 'linea', evScroll = 0, chips = [], cvListo = false;
const evUndo = [], evIcono = q => EV[q.e] ? EV[q.e][0].split(' ')[0] : '◆';

/* una sola etiqueta por grupo de eventos cercanos, para que no se encimen */
function evChips(g, Y) {
  if (!cvListo) {
    cvListo = true;
    cv.addEventListener('pointerdown', ev => {
      if (testing) return;
      const c = chips.find(c => ev.offsetX <= c.w && Math.abs(ev.offsetY - c.y) <= 18);
      if (!c) return;
      ev.stopImmediatePropagation(); ev.preventDefault();
      stop(); evT = c.l[0].t;
      setTimeout(() => c.l.length === 1 ? eventEdit(c.l[0]) : full(`${c.l.length} eventos aquí`, box => {
        for (const q of c.l) btn(box, `${sec_(q.t)} s · ${evName(q)}`, () => eventEdit(q));
        btn(box, 'Ver todos', eventList)
      }), 50)
    }, true)
  }
  const grupos = [];
  for (const q of evAqui().sort((a, b) => a.t - b.t)) {
    const y = Y(q.t), u = grupos.at(-1);
    if (u && Math.abs(y - u.y) < 30) u.l.push(q); else grupos.push({ y, l: [q] })
  }
  chips = grupos.filter(c => c.y > 0 && c.y < H);
  for (const c of chips) {
    const txt = c.l.length === 1 ? evIcono(c.l[0]) : `${evIcono(c.l[0])} ×${c.l.length}`;
    c.w = g.measureText(txt).width + 16;
    g.fillStyle = '#3ddc97';
    g.fillRect(0, c.y - 1, W, 2);
    g.fillStyle = '#10231c';
    g.fillRect(0, c.y - 12, c.w, 24);
    g.fillStyle = '#fff';
    g.fillText(txt, 8, c.y + 4)
  }
}

function eventLine(box, list) {
  el(box, 'div', 'Arrastra ≡ para cambiar el momento. Toca el nombre para editar.');
  if (evUndo.length) btn(box, '↶ Deshacer movimiento', () => {
    const [q, t] = evUndo.pop();
    if (events.includes(q)) { q.t = t; events.sort((a, b) => a.t - b.t); save() }
    eventList()
  });
  const buf = aud.inst?.buf, dur = buf?.duration || Math.max(30, ...events.map(q => q.t / 1000 + 10));
  const pps = Math.min(60, 16000 / dur), sc = el(box, 'div'), area = el(sc, 'div');
  sc.style.cssText = 'height:55vh;min-height:220px;overflow-y:auto;flex:none;background:#0006;border-radius:8px';
  area.style.cssText = 'position:relative';
  const onda = el(area, 'canvas'), x = onda.getContext('2d');
  onda.width = 56; onda.height = dur * pps;
  onda.style.cssText = `position:absolute;left:0;top:0;width:56px;height:${onda.height}px;background:#222`;
  if (buf) {
    const p = picos(buf);
    x.fillStyle = '#ffd23f88';
    for (let y = 0; y < onda.height; y += 2) {
      const m = p[Math.floor(y / pps * 100)] || 0;
      x.fillRect(28 - m * 14, y, m * 28, 2)
    }
  }
  x.fillStyle = '#fff'; x.font = '11px system-ui';
  for (let s = 0; s < dur; s += 2) x.fillText(s + ' s', 0, s * pps + 10);
  let fin = 0;
  for (const q of list) {
    const top = Math.max(q.t / 1000 * pps, fin), card = el(area, 'div');
    fin = top + 54;
    card.style.cssText = `position:absolute;top:${top}px;left:60px;right:4px;display:flex;gap:4px`;
    const h = btn(card, '≡', null), b = btn(card, '', () => eventEdit(q));
    const rotulo = t => b.textContent = `${sec_(t)} s · ${evName(q)}`;
    rotulo(q.t);
    h.style.cssText = 'width:48px;min-height:50px;margin:0;touch-action:none;flex:none';
    b.style.cssText = 'flex:1;min-width:0;min-height:50px;margin:0;text-align:left;font-size:14px';
    let y0 = null, s0 = 0, t = q.t;
    h.onpointerdown = ev => { h.setPointerCapture(ev.pointerId); y0 = ev.clientY; s0 = sc.scrollTop; t = q.t; card.style.zIndex = 2 };
    h.onpointermove = ev => {
      if (y0 === null) return;
      const r = sc.getBoundingClientRect();
      if (ev.clientY < r.top + 40) sc.scrollTop -= 12;
      if (ev.clientY > r.bottom - 40) sc.scrollTop += 12;
      const dy = ev.clientY - y0 + sc.scrollTop - s0, paso = 15000 / bpm();
      t = Math.abs(dy) < 4 ? q.t : Math.max(0, Math.round((q.t + dy / pps * 1000) / paso) * paso);
      card.style.transform = `translateY(${dy}px)`;
      rotulo(t)
    };
    h.onpointerup = () => {
      if (y0 === null) return;
      y0 = null; evScroll = sc.scrollTop;
      if (t !== q.t) { const antes = q.t; evUndo.push([evPoner(q, { ...q, t }), antes]); evT = t; save() }
      eventList()
    };
    h.onpointercancel = () => { y0 = null; eventList() }
  }
  area.style.height = Math.max(onda.height, fin) + 'px';
  sc.onscroll = () => evScroll = sc.scrollTop;
  sc.scrollTop = evScroll
}

/* cada dificultad comparte los eventos, pero sus cambios son propios (q.d = dónde vale; sin d = todas) */
const difAct = () => $('dif').value, evDif = (q, k = difAct()) => !q.d || q.d.includes(k), evAqui = () => events.filter(q => evDif(q));
function evPoner(old, neu, todas) {
  let puesto = neu;
  if (todas) {
    for (let i = events.length; i--;) if (events[i] === old || (old.g && events[i].g === old.g)) events.splice(i, 1);
  } else {
    const k = difAct(), resto = (old.d || DIFS).filter(x => x !== k);
    old.g ||= 'g' + Date.now() + Math.random();
    if (resto.length) old.d = resto; else events.splice(events.indexOf(old), 1);
    if (neu) puesto = { ...neu, d: [k], g: old.g };
  }
  if (puesto) events.push(puesto);
  events.sort((a, b) => a.t - b.t);
  return puesto
}
/* para el chart exportado: V-Slice comparte eventos, así que se marcan y un script los filtra */
const evExport = difs => events.filter(q => difs.some(k => evDif(q, k))).map(({ d, g, ...q }) => {
  const s = difs.filter(k => !d || d.includes(k));
  return s.length === difs.length ? q : { ...q, v: { ...q.v, modlabDif: s.join(',') } }
});
function difScript(id) {
  return `import funkin.modding.module.Module;

class Dificultad${id.replace(/[^a-z0-9]/g, '')} extends Module {
  function new() { super("${id}-dificultad"); }
  override function onSongLoaded(event) {
    super.onSongLoaded(event);
    if (event.id != "${id}") return;
    var ok = [];
    for (e in event.events) {
      var m = e.value == null ? null : e.value.modlabDif;
      if (m == null || m.split(",").indexOf(event.difficulty) >= 0) ok.push(e);
    }
    event.events = ok;
  }
}
`
}
