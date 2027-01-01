/* ---------- cinemáticas y video de fondo (mp4) ---------- */
const CINE = [['ini', 'Al principio'], ['fin', 'Al final']];
function cineMenu() {
  full('Cinemáticas y video (.mp4)', box => {
    el(box, 'b', 'Cinemáticas');
    for (const [k, t] of CINE) {
      fileIn(box, t + ' (.mp4)', async f => {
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
    el(box, 'div', 'Solo .mp4. Oculta personajes; se ven flechas, barra e iconos. También con el evento «Video de fondo».');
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

  const cls = 'Cine' + String(sn).replace(/[^a-zA-Z0-9]/g, '');
  add(`scripts/${sn}-cine.hxc`, enc(`import Std;
import funkin.Paths;
import funkin.modding.module.Module;
import funkin.play.PlayState;
import funkin.play.cutscene.VideoCutscene;
import funkin.play.cutscene.VideoCutscene.CutsceneType;

class ${cls} extends Module {
  var vistoIni = null;
  var vistoFin = null;
  var bgStarted = false;
  function new() { super("${sn}-cine"); }
  function esta() {
    var g = PlayState.instance;
    if (g == null || g.currentSong == null) return false;
    var sid = Std.string(g.currentSong.id);
    return sid == "${sn}" || sid.indexOf("${sn}") >= 0 || "${sn}".indexOf(sid) >= 0;
  }
  override function onCountdownStart(event) {
    super.onCountdownStart(event);
    if (${hay.ini ? 'true' : 'false'} && esta() && vistoIni != PlayState.instance) {
      vistoIni = PlayState.instance;
      event.cancel();
      VideoCutscene.play(Paths.videos("${sn}-ini"), CutsceneType.STARTING);
      return;
    }
    if (${hay.bg ? 'true' : 'false'} && esta() && !bgStarted) {
      bgStarted = true;
      playFondo(PlayState.instance);
    }
  }
  override function onSongStart(event) {
    super.onSongStart(event);
    if (${hay.bg ? 'true' : 'false'} && esta() && !bgStarted) {
      bgStarted = true;
      playFondo(PlayState.instance);
    }
  }
  override function onSongEnd(event) {
    super.onSongEnd(event);
    if (${hay.fin ? 'true' : 'false'} && esta() && vistoFin != PlayState.instance) {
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
    try {
      if (g._modlabVideoBg == true) {
        g._modlabVideoBg = null;
        playFondo(g);
      }
      if (g._modlabVideoBg == false) {
        g._modlabVideoBg = null;
        stopFondo(g);
      }
    } catch (e:Dynamic) {}
  }
  function hideChars(game, hide) {
    try {
      var st = game.currentStage;
      if (st == null) return;
      if (st.getDad() != null) st.getDad().visible = !hide;
      if (st.getBoyfriend() != null) st.getBoyfriend().visible = !hide;
      if (st.getGirlfriend() != null) st.getGirlfriend().visible = !hide;
    } catch (e:Dynamic) {}
  }
  function playFondo(game) {
    if (game == null) return;
    hideChars(game, true);
    try {
      VideoCutscene.play(Paths.videos("${sn}-bg"));
      try {
        if (VideoCutscene.vid != null) {
          VideoCutscene.vid.cameras = [game.camGame];
          VideoCutscene.vid.zIndex = -50;
        }
        if (VideoCutscene.blackScreen != null) {
          VideoCutscene.blackScreen.cameras = [game.camGame];
          VideoCutscene.blackScreen.zIndex = -60;
          VideoCutscene.blackScreen.visible = true;
        }
        if (game.camHUD != null) game.camHUD.visible = true;
        try { game.refresh(); } catch (e2:Dynamic) {}
      } catch (e3:Dynamic) {}
    } catch (e:Dynamic) {}
  }
  function stopFondo(game) {
    hideChars(game, false);
    try {
      if (VideoCutscene.vid != null) VideoCutscene.vid.visible = false;
      if (VideoCutscene.blackScreen != null) VideoCutscene.blackScreen.visible = false;
    } catch (e:Dynamic) {}
  }
}
`));
}
