/* ---------- interruptores ---------- */
const sw = () => scene.sw || (scene.sw = {}), activa = k => !!sw()[k];
function swMenu() {
  full('🎚 Interruptores', box => {
    const si = v => v ? '✅ Encendido: ' : '⬜ Apagado: ', cambiar = (k, v) => {
      sw()[k] = v;
      saveScene();
      swMenu()    
};
    el(box, 'h3', 'Mecánicas');
    for (const k in MEC) btn(box, si(activa(k)) + MEC[k].n, () => cambiar(k, !activa(k)));
    el(box, 'h3', 'Vida');
    btn(box, si(sw().drenar) + 'el enemigo quita vida al cantar', () => cambiar('drenar', sw().drenar ? 0 : 2));
    if (sw().drenar) {
      el(box, 'div', 'Vida que quita cada nota del enemigo (%). Nunca te mata.');
      const i = el(box, 'input');
      i.type = 'number';
      i.min = .5;
      i.max = 20;
      i.step = .5;
      i.value = sw().drenar;
      i.onchange = () => cambiar('drenar', Math.min(20, Math.max(.5, +i.value || 2)))
    }
    btn(box, '✔ Listo', closeModal, 'main')
  })
}
/* al probar: cada nota del enemigo resta vida, con un mínimo que no llega a matar */
let drenAntes = 0;
const overlaysDren = overlays;
overlays = function(c) {
  overlaysDren(c);
  const d = sw().drenar;
  if (d && testing && !dead && cur > drenAntes && cur - drenAntes < 500) for (const o of notes[$('dif').value] || []) if (o.d >= 4 && o.t > drenAntes && o.t <= cur) health = Math.min(health, Math.max(.02, health - d / 100));
  drenAntes = cur
};
function drenExport(add, sn) {
  const d = sw().drenar;
  if (!d) return;
  add(`scripts/${sn}-vida.hxc`, enc(`import funkin.modding.module.Module;
import funkin.play.PlayState;

class Vida${sn.replace(/[^a-z0-9]/g, '')} extends Module {
  function new() { super("${sn}-vida"); }
  override function onNoteHit(event) {
    super.onNoteHit(event);
    var game = PlayState.instance;
    if (game == null || game.currentSong == null || game.currentSong.id != "${sn}") return;
    if (event.note.noteData.getMustHitNote() || game.health <= 0.05) return;
    game.health = Math.max(0.05, game.health - ${d / 50});
  }
}
`))
}
/* Herramientas: sección de interruptores y biblioteca */
addEventListener('DOMContentLoaded', () => {
  const herrBase = herramientas;
  herramientas = function() {
    herrBase();
    const box = modalEl?.querySelector('.box');
    if (!box) return;
    const g = grupo(box, 'Interruptores');
    btn(g, '🎚 Interruptores', swMenu);
    box.append(box.querySelector('button.main'))
  };
  document.querySelectorAll('button').forEach(b => {
    if (/Herramientas/.test(b.textContent)) b.onclick = () => herramientas()  
});
});

/* ---------- script: quitar vida en un segundo exacto ---------- */
EV.ChVida = ['💔 Quitar vida', [['pct', 'Cuánto daño hace (%)', 'num', 10]]];
let vidaAntes = 0;
(function v() {
  requestAnimationFrame(v);
  if (playing && testing) for (const q of evAqui()) if (q.e === 'ChVida' && q.t > vidaAntes && q.t <= cur) {
    health = Math.max(0, health - q.v.pct / 100);
    if (health <= 0 && mode === 'h' && canDie && !dead) die()  
}
  vidaAntes = cur
})();
const drenBase = drenExport;
drenExport = (add, sn) => {
  drenBase(add, sn);
  const l = events.filter(q => q.e === 'ChVida');
  if (!l.length) return;
  add(`scripts/${sn}-quitar-vida.hxc`, enc(`import funkin.modding.module.Module;
import funkin.play.PlayState;
import funkin.Conductor;

class Vida${sn.replace(/[^a-z0-9]/g, '')} extends Module {
  var antes:Float = 0;
  function new() { super("${sn}-quitar-vida"); }
  override function onUpdate(event) {
    super.onUpdate(event);
    var game = PlayState.instance;
    if (game == null || game.currentSong.id != "${sn}") return;
    var ahora = Conductor.instance.songPosition;
    for (q in [${l.map(q => `[${q.t}, ${q.v.pct / 50}, ${JSON.stringify(q.d || [])}]`).join(', ')}])
      if ((q[2].length == 0 || q[2].indexOf(game.currentDifficulty) >= 0) && antes < q[0] && ahora >= q[0]) game.health -= q[1];
    antes = ahora;
  }
}
`))
};
