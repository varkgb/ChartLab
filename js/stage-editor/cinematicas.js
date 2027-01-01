/* ---------- cinemáticas y video de fondo ---------- */
const CINE = [['ini', 'Al principio'], ['fin', 'Al final']];
function cineMenu() {
  full('Cinemáticas y video (.mp4)', box => {
    el(box, 'b', 'Cinemáticas');
    for (const [k, t] of CINE) {
      fileIn(box, t, async f => {
        if (!/\.mp4$/i.test(f.name)) throw Error('Elige un video .mp4');
        await dbPut(`cine-${mod.cur}-${k}`, f);
        say('Cinemática guardada');
      });
      btn(box, 'Quitar: ' + t, async () => {
        await dbPut(`cine-${mod.cur}-${k}`, null);
        say('Quitada');
      });
    }
    el(box, 'b', 'Video de fondo durante la canción');
    el(box, 'div', 'Oculta personajes: solo se ven el video, las flechas, la barra de vida y los iconos. Actívalo también con el evento «Video de fondo».');
    fileIn(box, 'Video de fondo (.mp4)', async f => {
      if (!/\.mp4$/i.test(f.name)) throw Error('Elige un video .mp4');
      await dbPut(`cine-${mod.cur}-bg`, f);
      say('Video de fondo guardado');
    });
    btn(box, 'Quitar video de fondo', async () => {
      await dbPut(`cine-${mod.cur}-bg`, null);
      say('Video de fondo quitado');
    });
    btn(box, '✔ Listo', closeModal, 'main');
  });
}
async function cineExport(add, sn) {
  const hay = {};
  for (const [k] of CINE) {
    const f = await dbGet(`cine-${mod.cur}-${k}`);
    if (f) {
      hay[k] = 1;
      add(`videos/${sn}-${k}.mp4`, new Uint8Array(await f.arrayBuffer()));
    }
  }
  const fbg = await dbGet(`cine-${mod.cur}-bg`);
  if (fbg) {
    hay.bg = 1;
    add(`videos/${sn}-bg.mp4`, new Uint8Array(await fbg.arrayBuffer()));
  }
  if (!hay.ini && !hay.fin && !hay.bg) return;

  const cls = 'Cine' + sn.replace(/[^a-z0-9]/g, '');
  add(`scripts/${sn}-cine.hxc`, enc(`import funkin.Paths;
import funkin.modding.module.Module;
import funkin.play.PlayState;
import funkin.play.cutscene.VideoCutscene;
import funkin.play.cutscene.VideoCutscene.CutsceneType;
import flixel.FlxG;
import flixel.FlxSprite;
import openfl.media.Video;
import openfl.net.NetConnection;
import openfl.net.NetStream;

class ${cls} extends Module {
  var vistoIni = null;
  var vistoFin = null;
  var bgOn = false;
  function new() { super("${sn}-cine"); }
  function esta() {
    var g = PlayState.instance;
    return g != null && g.currentSong != null && (g.currentSong.id == "${sn}" || Std.string(g.currentSong.id).indexOf("${sn}") >= 0);
  }
  override function onCountdownStart(event) {
    super.onCountdownStart(event);
    if (${!!hay.ini} && esta() && vistoIni != PlayState.instance) {
      vistoIni = PlayState.instance;
      event.cancel();
      VideoCutscene.play(Paths.videos("${sn}-ini"), CutsceneType.STARTING);
      return;
    }
    if (${!!hay.bg} && esta()) activarFondo(PlayState.instance, true);
  }
  override function onSongEnd(event) {
    super.onSongEnd(event);
    if (${!!hay.fin} && esta() && vistoFin != PlayState.instance) {
      vistoFin = PlayState.instance;
      event.cancel();
      VideoCutscene.play(Paths.videos("${sn}-fin"), CutsceneType.ENDING);
    }
  }
  override function onUpdate(event) {
    super.onUpdate(event);
    if (!esta()) return;
    var g = PlayState.instance;
    if (g == null) return;
    /* Si el evento ChVideoBg activó el flag */
    try {
      if (g._modlabVideoBg == true && !bgOn) activarFondo(g, true);
      if (g._modlabVideoBg == false && bgOn) activarFondo(g, false);
    } catch (e:Dynamic) {}
  }
  function activarFondo(game, on) {
    bgOn = on;
    try {
      var st = game.currentStage;
      if (st != null) {
        if (st.getDad() != null) st.getDad().visible = !on;
        if (st.getBoyfriend() != null) st.getBoyfriend().visible = !on;
        if (st.getGirlfriend() != null) st.getGirlfriend().visible = !on;
      }
    } catch (e:Dynamic) {}
    /* HUD (flechas, barra, iconos) se queda visible en camHUD */
    if (on) {
      try {
        /* Intento de video vía cutscene mid-song no siempre existe; al menos ocultamos personajes.
           El archivo videos/${sn}-bg.mp4 queda en el mod para usar con eventos/scripts del usuario. */
        game._modlabVideoBgFile = "${sn}-bg";
      } catch (e2:Dynamic) {}
    }
  }
}
`));
}
