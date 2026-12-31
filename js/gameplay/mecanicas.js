/* ---------- mecánicas: atacar y esquivar ---------- */
const
  MEC = {
    ChDodge: { n: 'ESQUIVAR', c: '#e8433a', id: 'dodge', yo: /dodge/i, rival: /attack|shoot/i },
    ChAttack: { n: 'ATACAR', c: '#2f7de1', id: 'attack', yo: /attack|shoot/i, rival: /hurt|hit|dodge/i }  
};
for (const k in MEC) {
  const M = MEC[k];
  EV[k] = [
    (k === 'ChDodge' ? '🏃 ' : '⚔ ') + M.n,
    [
      ['aviso', 'Aparece cuántos segundos antes', 'num', 1],
      ['ventana', 'Margen para tocar (segundos)', 'num', .35],
      ['dano', 'Daño si fallas (% de vida; 100 = muerte)', 'num', 25],
      [
        'golpe',
        'Daño visual al rival',
        'sel',
        'si',
        [['si', 'Con animación del rival'], ['no', 'Sin animación del rival']]]]];
  if (k === 'ChAttack') EV[k][1].push(['quita', 'Vida que le quita al enemigo si aciertas (%)', 'num', 10]);
  for (const [s, t] of [['aviso', 'aviso'], ['ok', 'acierto'], ['mal', 'fallo']]) SONIDOS.push([M.id + '-' + s, M.n + ': sonido de ' + t, 'sounds/chartlab-' + M.id + '-' + s])
}
const mecCfg = k => {
  const a = scene.mec || (scene.mec = {});
  return a[k] || (a[k] = { x: 540, y: 260, w: 200, h: 200 })
};
function botonBase(M) {
  const c = lienzo(200, 200), x = c.getContext('2d');
  x.fillStyle = M.c;
  x.strokeStyle = '#fff';
  x.lineWidth = 10;
  x.beginPath();
  x.arc(100, 100, 92, 0, 7);
  x.fill();
  x.stroke();
  x.fillStyle = '#fff';
  x.font = 'bold 30px system-ui';
  x.textAlign = 'center';
  x.fillText(M.n, 100, 111);
  return c
}
const mecImg = new Map();
function pintarBoton(c, k, ms) {
  const h = mecCfg(k), a = h.anim;
  if (a) {
    let r = mecImg.get(a.png);
    if (!r) {
      mecImg.set(a.png, r = {});
      createImageBitmap(a.png).then(i => {
        r.img = i;
        r.fr = parseAtlas(a.xml)      
})    
}
    if (r.img) {
      const f = r.fr[Math.floor(ms * (a.fps || 24) / 1000) % r.fr.length];
      c.drawImage(r.img, f.x, f.y, f.w, f.h, h.x, h.y, h.w, h.h);
      return
    }
  }
  c.drawImage(botonBase(MEC[k]), h.x, h.y, h.w, h.h)
}
const mecHechas = new Set(), mecAvisadas = new Set();
let mecAntes = 0, mecForzar = null;
function mecResolver(q, bien) {
  const M = MEC[q.e];
  mecHechas.add(q);
  tocar(M.id + (bien ? '-ok' : '-mal'), false);
  mecForzar = { at: cur, M, bien, golpe: q.v.golpe !== 'no' };
  if (bien && q.e === 'ChAttack') health = Math.min(1, health + (q.v.quita ?? 10) / 100);
  if (!bien) {
    health = Math.max(0, health - q.v.dano / 100);
    if (health <= 0 && mode === 'h' && canDie) die()  
}
  dirty = true
}
const overlaysBase = overlays;
overlays = function(c) {
  overlaysBase(c);
  if (!testing || dead) return;
  if (cur < mecAntes - 100) {
    mecHechas.clear();
    mecAvisadas.clear();
    mecForzar = null  
}
  mecAntes = cur;
  for (const q of evAqui()) {
    if (!MEC[q.e] || !activa(q.e) || mecHechas.has(q)) continue;
    const ini = q.t - q.v.aviso * 1000, fin = q.t + q.v.ventana * 1000;
    if (cur < ini) continue;
    if (cur > fin) {
      if (cur - fin < 500) mecResolver(q, false); else mecHechas.add(q);
      continue    
}
    if (!mecAvisadas.has(q)) {
      mecAvisadas.add(q);
      tocar(MEC[q.e].id + '-aviso', false)    
}
    pintarBoton(c, q.e, cur - ini)
  }
};
const animNowBase = animNow;
animNow = function(e, m) {
  const f = mecForzar;
  if (f && cur >= f.at && cur < f.at + 600) {
    const
      re = e.kind === 'bf' ? (f.bien ? f.M.yo : /hurt|hit|miss/i) : e.kind === 'dad' && f.golpe ? (f.bien ? f.M.rival : null) : null,
      a = re && m.anims.find(q => re.test(q.name));
    if (a) return { a, t: cur - f.at }
  }
  return animNowBase(e, m)
};
function mecTocar(k) {
  for (const q of evAqui()) if (q.e === k && !mecHechas.has(q) && Math.abs(cur - q.t) <= q.v.ventana * 1000) {
    mecResolver(q, true);
    return  
}
}
$('sc').addEventListener('pointerdown', ev => {
  if (!testing || dead) return;
  const p = SW / ev.currentTarget.clientWidth, x = ev.offsetX * p / K - OX, y = ev.offsetY * p / K - OT;
  for (const k in MEC) {
    const h = mecCfg(k);
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) mecTocar(k)  
}
});
addEventListener('keydown', ev => {
  if (testing && !dead && ev.code === 'Space') for (const k in MEC) mecTocar(k)
});
/* T19: hub unificado de mecánicas */
function mecanicasHub() {
  full('Mecánicas', box => {
    el(box, 'div', 'Atacar, esquivar, vida, notas especiales y pantalla de muerte.');
    const g = el(box, 'div', null, 'grid');
    btn(g, '⚔ Atacar y esquivar', () => mecMenu());
    btn(g, '💔 Quitar vida', () => vidaMenu());
    btn(g, '💥 Notas especiales', () => typeof specialMenu === 'function' && specialMenu());
    btn(g, '💀 Animación de muerte', () => typeof deathMenu === 'function' && deathMenu('bf'));
    btn(g, '🎚 Interruptores', () => typeof swMenu === 'function' && swMenu());
    el(box, 'div', 'Cómo funciona: activa Atacar/Esquivar en Interruptores, coloca eventos en el chart y ajusta posición aquí. Quitar vida puede ser por evento o por cada nota del enemigo.');
    btn(box, '✔ Listo', closeModal, 'main');
  });
}

function vidaMenu() {
  full('Quitar vida', box => {
    el(box, 'div', 'Dos formas: un evento en un segundo exacto, o que el enemigo quite vida al cantar.');
    el(box, 'h3', 'Evento “Quitar vida”');
    el(box, 'div', 'Agrégalo desde Eventos (categoría Personajes y objetos o similar). Indica el % de daño en ese segundo.');
    const nVida = events.filter(q => q.e === 'ChVida').length;
    el(box, 'div', nVida ? ('Hay ' + nVida + ' evento(s) de quitar vida en esta canción.') : 'No hay eventos de quitar vida todavía.');
    btn(box, '✨ Ir a eventos', () => typeof eventList === 'function' ? eventList() : ($('evs') && $('evs').click()));
    el(box, 'h3', 'El enemigo quita vida al cantar');
    const d = sw().drenar;
    btn(box, (d ? '✅ Encendido: ' : '⬜ Apagado: ') + 'el enemigo quita vida al cantar', () => {
      sw().drenar = d ? 0 : 2;
      saveScene();
      vidaMenu();
    });
    if (d) {
      el(box, 'div', 'Vida que quita cada nota del enemigo (%). Nunca te mata del todo.');
      const i = el(box, 'input');
      i.type = 'number';
      i.min = 0.5;
      i.max = 20;
      i.step = 0.5;
      i.value = d;
      i.style.minHeight = '48px';
      i.onchange = () => {
        sw().drenar = Math.min(20, Math.max(0.5, +i.value || 2));
        saveScene();
      };
    }
    btn(box, '← Volver a mecánicas', () => typeof modalAtras === 'function' ? modalAtras() : mecanicasHub());
    btn(box, '✔ Listo', closeModal, 'main');
  });
}

function mecMenu(k) {
  const on = Object.keys(MEC).filter(activa);
  if (!on.length) return full('Atacar y esquivar', box => {
    el(box, 'div', 'No tienes ninguna mecánica activada. Actívala en Interruptores o desde el hub de Mecánicas.');
    btn(box, '🎚 Interruptores', () => typeof swMenu === 'function' && swMenu());
    btn(box, '← Mecánicas', mecanicasHub);
    btn(box, 'Entendido', closeModal, 'main');
  });
  if (!on.includes(k)) k = on[0];
  full('Atacar y esquivar', box => {
    const M = MEC[k], h = mecCfg(k), g0 = el(box, 'div', null, 'grid');
    for (const j of on) btn(g0, MEC[j].n, () => mecMenu(j), j === k ? 'main' : '');
    el(box, 'div', 'Arrastra el botón donde quieras.');
    lienzoEscena(box, () => h, c => pintarBoton(c, k, performance.now()));
    const
      talla = f => () => {
        const w = h.w * f, a = h.h * f;
        h.x -= (w - h.w) / 2;
        h.y -= (a - h.h) / 2;
        h.w = w;
        h.h = a;
        saveScene()      
},
      g = el(box, 'div', null, 'grid');
    btn(g, '➖ Achicar', talla(1 / 1.15));
    btn(g, '➕ Agrandar', talla(1.15));
    const
      poner = async a => {
        h.anim = a;
        await saveScene();
        mecMenu(k)      
},
      tmp = {},
      par = async () => {
        if (tmp.png && tmp.xml) {
          const fr = parseAtlas(tmp.xml);
          await poner({ ...tmp, pre: baseName(fr[0]), fps: 24 })        
}
      };
    fileIn(box, 'Animación en GIF', async f => {
      const q = await gifCuadros(f), s = await hojaDe({ idle: q.cuadros }, 0);
      await poner({ png: s.png, xml: s.xml, pre: 'idle', fps: q.fps })
    });
    fileIn(box, 'O imagen (.png o .astc)', async f => {
      tmp.png = await asImage(f);
      await par()    
});
    fileIn(box, 'y su XML', async f => {
      tmp.xml = await f.text();
      await par()    
});
    btn(box, 'Usar botón por defecto', () => poner(undefined));
    btn(box, '🔊 Sonidos', () => sndMenu([M.id + '-aviso', M.id + '-ok', M.id + '-mal'], () => mecMenu(k)));
    btn(box, '← Mecánicas', mecanicasHub);
    btn(box, '✔ Listo', closeModal, 'main');
  });
}

/* script del juego */
async function mecExport(add, sn) {
  const l = events.filter(q => MEC[q.e] && activa(q.e));
  if (!l.length) return;
  const prep = [];
  for (const k in MEC) {
    const
      M = MEC[k],
      h = mecCfg(k),
      a = h.anim || {
        png: await cvBlob(botonBase(M)),
        xml: '<?xml version="1.0" encoding="utf-8"?>\n<TextureAtlas imagePath="sheet.png"><SubTexture name="idle0000" x="0" y="0" width="200" height="200"/></TextureAtlas>',
        pre: 'idle',
        fps: 24      
};
    add('shared/images/chartlab/' + M.id + '.png', await pngBytes(a.png));
    add('shared/images/chartlab/' + M.id + '.xml', enc(a.xml));
    prep.push(`      case "${M.id}": armar(s, "${M.id}", ${JSON.stringify(a.pre)}, ${a.fps}, ${Math.round(h.x)}, ${Math.round(h.y)}, ${Math.round(h.w)}, ${Math.round(h.h)});`)
  }
  const
    filas = l.map(q => `["${MEC[q.e].id}", ${Math.round(q.t)}, ${q.v.aviso * 1000}, ${q.v.ventana * 1000}, ${q.v.dano / 50}, ${q.v.golpe !== 'no'}, ${q.e === 'ChAttack' ? (q.v.quita ?? 10) / 50 : 0}]`).join(', ');
  add(`scripts/${sn}-mecanicas.hxc`, enc(`import flixel.FlxG;
import flixel.FlxSprite;
import funkin.Assets;
import funkin.Conductor;
import funkin.Paths;
import funkin.audio.FunkinSound;
import funkin.modding.module.Module;
import funkin.play.PlayState;

class Mecanicas${sn.replace(/[^a-z0-9]/g, '')} extends Module {
  var lista = [${filas}];
  var difs = [${l.map(q => JSON.stringify(q.d || []))}];
  var estado = [];
  var botones = [];
  var juego = null;
  var antes = 0.0;
  function new() { super("${sn}-mecanicas"); }
  override function onUpdate(event) {
    super.onUpdate(event);
    var game = PlayState.instance;
    if (game == null || game.currentSong == null || game.currentSong.id != "${sn}") return;
    var ahora = Conductor.instance.songPosition;
    if (juego != game || ahora < antes - 100) {
      for (b in botones) if (b != null) b.visible = false;
      juego = game; estado = []; botones = [];
      for (m in lista) { estado.push(0); botones.push(null); }
    }
    antes = ahora;
    for (i in 0...lista.length) {
      if (difs[i].length > 0 && difs[i].indexOf(game.currentDifficulty) < 0) continue;
      var m = lista[i];
      if (estado[i] == 2 || ahora < m[1] - m[2]) continue;
      if (estado[i] == 0) {
        estado[i] = 1;
        preparar(m[0], i);
        sonar(m[0], "aviso");
      }
      var b = botones[i];
      if (ahora > m[1] + m[3]) terminar(game, i, false);
      else if (Math.abs(ahora - m[1]) <= m[3] && tocado(b)) terminar(game, i, true);
    }
  }
  function preparar(tipo, s) {
    switch (tipo) {
${prep.join('\n')}
    }
  }
  function armar(i, tipo, pre, fps, x, y, w, h) {
    var b = new FlxSprite(x - 640 + FlxG.width / 2, y);
    b.frames = Paths.getSparrowAtlas("chartlab/" + tipo);
    b.animation.addByPrefix("a", pre, fps, true);
    b.animation.play("a");
    b.setGraphicSize(w, h);
    b.updateHitbox();
    b.cameras = [PlayState.instance.camHUD];
    PlayState.instance.add(b);
    botones[i] = b;
  }
  function tocado(b) {
    if (FlxG.keys != null && FlxG.keys.justPressed.SPACE) return true;
    if (!FlxG.mouse.justPressed) return false;
    var p = FlxG.mouse.getViewPosition(PlayState.instance.camHUD);
    return p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;
  }
  function sonar(tipo, cual) {
    var ruta = Paths.sound("chartlab-" + tipo + "-" + cual);
    if (Assets.exists(ruta)) FunkinSound.playOnce(ruta);
  }
  function terminar(game, i, bien) {
    var m = lista[i];
    estado[i] = 2;
    botones[i].visible = false;
    sonar(m[0], bien ? "ok" : "mal");
    if (!bien) { game.health -= m[4]; return; }
    game.health += m[6];
    var bf = game.currentStage.getBoyfriend();
    if (bf != null) bf.playAnimation(m[0], true);
    var dad = game.currentStage.getDad();
    if (m[5] && dad != null) dad.playAnimation(m[0] == "dodge" ? "attack" : "hurt", true);
  }
}
`))
}

