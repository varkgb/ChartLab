/* ---------- cinemáticas y video de fondo (mp4) ---------- */
const CINE = [
  ['ini', 'Al principio (cinemática)'],
  ['fin', 'Al final (cinemática)'],
  ['bg', 'Video de fondo durante la canción']
];

function cineKey(k) {
  return `cine-${mod.cur}-${k}`;
}

async function cineTiene(k) {
  try {
    const f = await dbGet(cineKey(k));
    return !!(f && (f.size || f.arrayBuffer));
  } catch (e) {
    return false;
  }
}

function cinePreview(file, box) {
  if (!file) return;
  const old = box.querySelector('video.cine-prev');
  if (old) {
    try { URL.revokeObjectURL(old.src); } catch (e) {}
    old.remove();
  }
  const v = document.createElement('video');
  v.className = 'cine-prev';
  v.controls = true;
  v.playsInline = true;
  v.muted = true;
  v.style.cssText = 'width:100%;max-height:220px;background:#000;border-radius:8px;margin:8px 0';
  v.src = URL.createObjectURL(file);
  v.onloadeddata = () => { try { v.currentTime = 0.1; } catch (e) {} };
  box.appendChild(v);
}

function cineMenu() {
  full('Cinemáticas y video (.mp4)', async box => {
    el(box, 'div', 'Solo archivos .mp4. Si el video es vertical, el juego rellena con negro a los lados.');
    for (const [k, t] of CINE) {
      const row = el(box, 'div');
      row.style.cssText = 'margin:10px 0;padding:8px;border:1px solid #333;border-radius:8px';
      const status = el(row, 'div');
      const has = await cineTiene(k);
      status.textContent = has ? `✅ ${t}: importado` : `○ ${t}: sin archivo`;
      status.style.color = has ? '#3ddc97' : '#aaa';

      if (has) {
        try {
          const f = await dbGet(cineKey(k));
          if (f) cinePreview(f, row);
        } catch (e) {}
      }

      fileIn(row, has ? 'Reemplazar .mp4' : 'Importar .mp4', async f => {
        if (!/\.mp4$/i.test(f.name)) throw Error('Elige un video .mp4');
        await dbPut(cineKey(k), f);
        say('Guardado: ' + t);
        cineMenu(); /* refrescar estado */
      });
      if (has) {
        btn(row, 'Quitar', async () => {
          await dbPut(cineKey(k), null);
          say('Quitado: ' + t);
          cineMenu();
        });
      }
    }
    btn(box, '✔ Listo', closeModal, 'main');
  });
}

async function cineExport(add, sn) {
  const hay = {};
  for (const [k] of CINE) {
    const f = await dbGet(cineKey(k));
    if (!f) continue;
    hay[k] = 1;
    /* Estructura tipo Mario: videos/nombreCancion/ini.mp4 */
    const sub = k === 'bg' ? 'bg' : k;
    add(`videos/${sn}/${sub}.mp4`, new Uint8Array(await f.arrayBuffer()));
  }
  if (!hay.ini && !hay.fin && !hay.bg) return;

  const cls = 'Cine' + String(sn).replace(/[^a-zA-Z0-9]/g, '');
  /* Paths.videos('song/bg') → assets/videos/song/bg.mp4 (sin doble videos/) */
  add(`scripts/${sn}-cine.hxc`, enc(`import Std;
import funkin.Paths;
import funkin.modding.module.Module;
import funkin.play.PlayState;
import funkin.play.cutscene.VideoCutscene;
import funkin.play.cutscene.CutsceneType;
import flixel.FlxG;
import funkin.graphics.FunkinSprite;

class ${cls} extends Module {
  var vistoIni = null;
  var vistoFin = null;
  var bgStarted = false;
  var letter:FunkinSprite = null;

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
      playCut(Paths.videos("${sn}/ini"), CutsceneType.STARTING);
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
      playCut(Paths.videos("${sn}/fin"), CutsceneType.ENDING);
    }
  }

  override function onUpdate(event) {
    super.onUpdate(event);
    if (!esta()) return;
    var g = PlayState.instance;
    if (g == null) return;
    try {
      if (g._modlabVideoBg == true) { g._modlabVideoBg = null; playFondo(g); }
      if (g._modlabVideoBg == false) { g._modlabVideoBg = null; stopFondo(g); }
    } catch (e:Dynamic) {}
  }

  function playCut(path:String, tipo:Dynamic) {
    try {
      VideoCutscene.play(path, tipo);
    } catch (e:Dynamic) {
      try { VideoCutscene.play(path); } catch (e2:Dynamic) {}
    }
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

  function ensureLetter(game) {
    /* Pantalla negra detrás del video (letterbox si es vertical) */
    if (letter != null) return;
    try {
      letter = new FunkinSprite(0, 0);
      letter.makeSolidColor(FlxG.width * 2, FlxG.height * 2, 0xFF000000);
      letter.cameras = [game.camGame];
      letter.zIndex = -100;
      letter.scrollFactor.set(0, 0);
      game.add(letter);
      try { game.refresh(); } catch (e:Dynamic) {}
    } catch (e:Dynamic) {}
  }

  function playFondo(game) {
    if (game == null) return;
    hideChars(game, true);
    ensureLetter(game);
    if (letter != null) letter.visible = true;
    try {
      /* Solo el nombre relativo: Paths.videos ya pone videos/ */
      var path = Paths.videos("${sn}/bg");
      VideoCutscene.play(path);
      try {
        if (VideoCutscene.blackScreen != null) {
          VideoCutscene.blackScreen.visible = true;
          VideoCutscene.blackScreen.cameras = [game.camGame];
          VideoCutscene.blackScreen.zIndex = -90;
        }
        if (VideoCutscene.vid != null) {
          /* Fondo: cámara del juego; HUD (flechas/barra) queda encima */
          VideoCutscene.vid.cameras = [game.camGame];
          VideoCutscene.vid.zIndex = -40;
          try {
            VideoCutscene.vid.setGraphicSize(0, FlxG.height);
            VideoCutscene.vid.updateHitbox();
            VideoCutscene.vid.screenCenter();
          } catch (eFit:Dynamic) {}
        }
        if (game.camHUD != null) {
          game.camHUD.visible = true;
          game.camHUD.alpha = 1;
        }
        try { game.refresh(); } catch (e2:Dynamic) {}
      } catch (e3:Dynamic) {}
    } catch (e:Dynamic) {}
  }

  function stopFondo(game) {
    hideChars(game, false);
    if (letter != null) letter.visible = false;
    try {
      if (VideoCutscene.vid != null) VideoCutscene.vid.visible = false;
      if (VideoCutscene.blackScreen != null) VideoCutscene.blackScreen.visible = false;
    } catch (e:Dynamic) {}
  }
}
`));
}
