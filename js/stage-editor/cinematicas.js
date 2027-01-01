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
    return !!(f && (f.size || f.name));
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

/* ---- preview en la app al Probar ---- */
let cineAppBg = null, cineAppOv = null;

function cineAppStop() {
  if (cineAppBg) {
    try { cineAppBg.pause(); } catch (e) {}
    try { URL.revokeObjectURL(cineAppBg.src); } catch (e) {}
    cineAppBg.remove();
    cineAppBg = null;
  }
  if (cineAppOv) {
    cineAppOv.remove();
    cineAppOv = null;
  }
}

async function cineAppPlay(k, { loop = false, full = false } = {}) {
  cineAppStop();
  let f = null;
  try { f = await dbGet(cineKey(k)); } catch (e) {}
  if (!f) return false;
  const wrap = document.createElement('div');
  wrap.id = 'cine-app-ov';
  wrap.style.cssText = full
    ? 'position:fixed;inset:0;z-index:9998;background:#000;display:flex;align-items:center;justify-content:center'
    : 'position:fixed;inset:0;z-index:1;background:#000;pointer-events:none';
  const v = document.createElement('video');
  v.playsInline = true;
  v.muted = !full; /* fondo silencioso; cinemática puede sonar */
  v.loop = loop;
  v.style.cssText = full
    ? 'max-width:100%;max-height:100%;width:auto;height:auto;background:#000'
    : 'width:100%;height:100%;object-fit:contain;background:#000';
  v.src = URL.createObjectURL(f);
  wrap.appendChild(v);
  document.body.appendChild(wrap);
  cineAppOv = wrap;
  cineAppBg = v;
  try { await v.play(); } catch (e) {}
  return true;
}

/** Llamar al entrar en modo Probar (vertical) */
async function cineAppOnTestStart() {
  /* cinemática de inicio a pantalla completa, luego fondo en loop detrás del canvas */
  const hasIni = await cineTiene('ini');
  if (hasIni) {
    await cineAppPlay('ini', { full: true, loop: false });
    await new Promise(res => {
      if (!cineAppBg) return res();
      const done = () => { cineAppBg.removeEventListener('ended', done); res(); };
      cineAppBg.addEventListener('ended', done);
      setTimeout(res, 60000);
    });
    cineAppStop();
  }
  if (await cineTiene('bg')) {
    await cineAppPlay('bg', { full: false, loop: true });
    /* canvas encima del video (vertical cv o horizontal sc) */
    const cvs = [
      document.getElementById('sc'),
      document.getElementById('cv'),
      document.querySelector('canvas')
    ].filter(Boolean);
    for (const cv of cvs) {
      cv.style.position = 'relative';
      cv.style.zIndex = '2';
      cv.style.background = 'transparent';
    }
  }
}

/** Al salir de probar o al terminar la canción: cinemática final */
async function cineAppOnTestEnd() {
  const hadFin = await cineTiene('fin');
  cineAppStop();
  if (hadFin) {
    await cineAppPlay('fin', { full: true, loop: false });
    await new Promise(res => {
      if (!cineAppBg) return res();
      const done = () => { cineAppBg.removeEventListener('ended', done); res(); };
      cineAppBg.addEventListener('ended', done);
      setTimeout(res, 60000);
    });
    cineAppStop();
  }
  const cvs = [
    document.getElementById('sc'),
    document.getElementById('cv'),
    document.querySelector('canvas')
  ].filter(Boolean);
  for (const cv of cvs) {
    cv.style.background = '';
    cv.style.zIndex = '';
  }
}

function cineMenu() {
  full('Cinemáticas y video (.mp4)', async box => {
    el(box, 'div', 'Solo .mp4. Vertical → bandas negras. Al Probar en la app también se ven.');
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
        cineMenu();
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
    const sub = k;
    const bytes = new Uint8Array(await f.arrayBuffer());
    /* 
      Paths.videos("cancion/bg") en V-Slice busca:
        assets/videos/videos/cancion/bg.mp4
      Por eso colocamos en videos/videos/...
    */
    add(`videos/videos/${sn}/${sub}.mp4`, bytes);
    add(`videos/${sn}/${sub}.mp4`, bytes);
  }
  if (!hay.ini && !hay.fin && !hay.bg) return;

  const cls = 'Cine' + String(sn).replace(/[^a-zA-Z0-9]/g, '');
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
  var bgVid:Dynamic = null;

  function new() { super("${sn}-cine"); }

  function esta() {
    var g = PlayState.instance;
    if (g == null || g.currentSong == null) return false;
    var sid = Std.string(g.currentSong.id);
    return sid == "${sn}" || sid.indexOf("${sn}") >= 0 || "${sn}".indexOf(sid) >= 0;
  }

  function videoPath(name:String):String {
    return Paths.videos("${sn}/" + name);
  }

  function tryCutscene(name:String, ?tipo:Dynamic) {
    var paths = [Paths.videos("${sn}/" + name), Paths.videos(name), "${sn}/" + name];
    for (p in paths) {
      try {
        if (tipo != null) VideoCutscene.play(p, tipo);
        else VideoCutscene.play(p);
        return true;
      } catch (e:Dynamic) {}
    }
    return false;
  }

  override function onCountdownStart(event) {
    super.onCountdownStart(event);
    if (${hay.ini ? 'true' : 'false'} && esta() && vistoIni != PlayState.instance) {
      vistoIni = PlayState.instance;
      event.cancel();
      tryCutscene("ini", CutsceneType.STARTING);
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
      tryCutscene("fin", CutsceneType.ENDING);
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
    if (letter != null) return;
    try {
      letter = new FunkinSprite(0, 0);
      letter.makeSolidColor(FlxG.width * 2, FlxG.height * 2, 0xFF000000);
      letter.cameras = [game.camGame];
      letter.zIndex = -200;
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

    // Intento principal: video sprite real (fondo)
    try {
      if (bgVid != null) {
        try { bgVid.destroy(); } catch (e:Dynamic) {}
        bgVid = null;
      }
      var path = videoPath("bg");
      var VidClass:Dynamic = null;
      try { VidClass = Type.resolveClass("funkin.graphics.video.FunkinVideoSprite"); } catch (e:Dynamic) {}
      if (VidClass == null) try { VidClass = Type.resolveClass("hxvlc.flixel.FlxVideoSprite"); } catch (e:Dynamic) {}
      if (VidClass == null) try { VidClass = Type.resolveClass("funkin.graphics.FlxVideoSprite"); } catch (e:Dynamic) {}

      if (VidClass != null) {
        bgVid = Type.createInstance(VidClass, [0, 0]);
        bgVid.cameras = [game.camGame];
        bgVid.zIndex = -50;
        bgVid.scrollFactor.set(0, 0);
        game.add(bgVid);
        try { game.refresh(); } catch (e:Dynamic) {}

        var loaded = false;
        try { loaded = bgVid.load(path, [":input-repeat=65535"]); } catch (e1:Dynamic) {
          try { loaded = bgVid.load(path); } catch (e2:Dynamic) {}
        }
        if (loaded) {
          try { bgVid.play(); } catch (e:Dynamic) {}
          try {
            bgVid.setGraphicSize(0, FlxG.height);
            bgVid.updateHitbox();
            bgVid.screenCenter();
          } catch (eFit:Dynamic) {}
        }
      }
    } catch (eVid:Dynamic) {}

    // Fallback: VideoCutscene
    if (bgVid == null) {
      tryCutscene("bg");
      try {
        if (VideoCutscene.vid != null) {
          VideoCutscene.vid.cameras = [game.camGame];
          VideoCutscene.vid.zIndex = -40;
          try {
            VideoCutscene.vid.setGraphicSize(0, FlxG.height);
            VideoCutscene.vid.updateHitbox();
            VideoCutscene.vid.screenCenter();
          } catch (eFit:Dynamic) {}
        }
      } catch (e:Dynamic) {}
    }

    if (game.camHUD != null) {
      game.camHUD.visible = true;
      game.camHUD.alpha = 1;
    }
    try { game.refresh(); } catch (e2:Dynamic) {}
  }

  function stopFondo(game) {
    hideChars(game, false);
    if (letter != null) letter.visible = false;
    try {
      if (bgVid != null) {
        try { bgVid.stop(); } catch (e:Dynamic) {}
        try { bgVid.destroy(); } catch (e:Dynamic) {}
        bgVid = null;
      }
      if (VideoCutscene.vid != null) VideoCutscene.vid.visible = false;
      if (VideoCutscene.blackScreen != null) VideoCutscene.blackScreen.visible = false;
    } catch (e:Dynamic) {}
  }
}
`));
}
