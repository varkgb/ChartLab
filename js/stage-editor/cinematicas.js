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
  if (mode === 'h') return; /* en horizontal lo hace cineH */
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
    /* Paths.videos("cancion/bg") en V-Slice busca en videos/videos/cancion/bg.mp4 */
    add(`videos/videos/${sn}/${k}.mp4`, new Uint8Array(await f.arrayBuffer()));
  }
  if (!hay.ini && !hay.fin && !hay.bg) return;

  const cls = 'Cine' + String(sn).replace(/[^a-zA-Z0-9]/g, '');
  /*
    V-Slice bloquea Type.resolveClass / Type.createInstance en los scripts,
    así que FunkinVideoSprite se importa y se crea directo.
    El video se añade a PlayState con zIndex 850: tapa escenario y personajes
    (la capa del escenario es 0) y deja las flechas y la vida por encima.
  */
  add(`scripts/${sn}-cine.hxc`, enc(`import flixel.FlxG;
import flixel.text.FlxText;
import funkin.Assets;
import funkin.Paths;
import funkin.graphics.FunkinSprite;
import funkin.graphics.video.FunkinVideoSprite;
import funkin.modding.module.Module;
import funkin.play.PlayState;
import funkin.play.cutscene.CutsceneType;
import funkin.play.cutscene.VideoCutscene;

class ${cls} extends Module {
  var juego = null;
  var vistoIni = null;
  var vistoFin = null;
  var video = null;
  var negro = null;
  var sonando = false;
  var quiere = true;
  var pausado = false;
  var espera = 0.0;
  var conBytes = false;
  var fallo = false;

  function new() { super("${sn}-cine"); }

  function esta() {
    var g = PlayState.instance;
    return g != null && g.currentSong != null && g.currentSong.id == "${sn}";
  }

  // al salir y volver a entrar, el PlayState es otro: lo viejo ya no sirve
  function revisarPartida() {
    if (juego == PlayState.instance) return;
    juego = PlayState.instance;
    video = null;
    negro = null;
    sonando = false;
    quiere = true;
    pausado = false;
    fallo = false;
  }

  // lo llama el evento "Video de fondo" del chart
  function fondo(on) {
    revisarPartida();
    quiere = on;
  }

  override function onCountdownStart(event) {
    super.onCountdownStart(event);
    if (!esta()) return;
    revisarPartida();
    if (${hay.ini ? 'true' : 'false'} && vistoIni != PlayState.instance) {
      vistoIni = PlayState.instance;
      event.cancel();
      VideoCutscene.play(Paths.videos("${sn}/ini"), CutsceneType.STARTING);
    }
  }

  override function onSongStart(event) {
    super.onSongStart(event);
    if (!esta()) return;
    revisarPartida();
    sonando = true;
  }

  override function onUpdate(event) {
    super.onUpdate(event);
    if (!${hay.bg ? 'true' : 'false'} || !esta()) return;
    revisarPartida();
    if (!sonando || fallo) return;
    if (video == null) { crear(); return; }

    var img = video.bitmap.bitmapData;
    var listo = img != null && img.width > 1;
    video.visible = listo && quiere;
    negro.visible = listo && quiere;
    if (listo) {
      // el zoom de la cámara no debe agrandar el video
      var s = Math.min(FlxG.width / img.width, FlxG.height / img.height) / PlayState.instance.camGame.zoom;
      video.scale.set(s, s);
      video.updateHitbox();
      video.screenCenter();
    } else if (!pausado) {
      espera += FlxG.elapsed;
      if (espera > 3) reintentar();
    }
  }

  function opciones() {
    return [":input-repeat=65535", ":no-audio"];
  }

  function crear() {
    var g = PlayState.instance;
    try {
      negro = new FunkinSprite(0, 0);
      negro.makeSolidColor(FlxG.width * 3, FlxG.height * 3, 0xFF000000);
      negro.scrollFactor.set(0, 0);
      negro.screenCenter();
      negro.cameras = [g.camGame];
      negro.zIndex = 850;
      negro.visible = false;
      g.add(negro);

      video = new FunkinVideoSprite(0, 0);
      video.scrollFactor.set(0, 0);
      video.cameras = [g.camGame];
      video.zIndex = 851;
      video.visible = false;
      g.add(video);
      g.refresh();

      espera = 0.0;
      conBytes = false;
      var ruta = Paths.videos("${sn}/bg");
      var archivo = Assets.getPath(ruta);
      if (archivo != null && video.load(archivo, opciones())) video.play();
      else reintentar();
    } catch (e:Dynamic) {
      aviso("" + e);
    }
  }

  // segundo intento leyendo el mp4 desde memoria (mods en .zip)
  function reintentar() {
    if (conBytes) { aviso("no se pudo abrir bg.mp4"); return; }
    conBytes = true;
    espera = 0.0;
    try {
      video.stop();
      if (video.load(Assets.getBytes(Paths.videos("${sn}/bg")), opciones())) video.play();
      else aviso("no se pudo cargar bg.mp4");
    } catch (e:Dynamic) {
      aviso("" + e);
    }
  }

  // si algo falla, se ve en pantalla en vez de quedar en silencio
  function aviso(msg) {
    fallo = true;
    if (negro != null) negro.visible = false;
    var t = new FlxText(0, 150, FlxG.width, "ModLab video: " + msg);
    t.setFormat(null, 24, 0xFFFFFFFF, "center");
    t.cameras = [PlayState.instance.camHUD];
    PlayState.instance.add(t);
  }

  function quitar() {
    if (video != null) {
      video.stop();
      PlayState.instance.remove(video, true);
      video.destroy();
      video = null;
    }
    if (negro != null) {
      PlayState.instance.remove(negro, true);
      negro.destroy();
      negro = null;
    }
    sonando = false;
    pausado = false;
  }

  override function onPause(event) {
    super.onPause(event);
    if (!esta() || video == null) return;
    pausado = true;
    video.pause();
  }

  override function onResume(event) {
    super.onResume(event);
    if (!esta() || video == null) return;
    pausado = false;
    video.resume();
  }

  override function onSongRetry(event) {
    super.onSongRetry(event);
    if (!esta()) return;
    revisarPartida();
    quitar();
    quiere = true;
    fallo = false;
  }

  override function onGameOver(event) {
    super.onGameOver(event);
    if (esta()) quitar();
  }

  override function onSongEnd(event) {
    super.onSongEnd(event);
    if (!esta()) return;
    quitar();
    if (${hay.fin ? 'true' : 'false'} && vistoFin != PlayState.instance) {
      vistoFin = PlayState.instance;
      event.cancel();
      VideoCutscene.play(Paths.videos("${sn}/fin"), CutsceneType.ENDING);
    }
  }
}
`));
}

/* Horizontal: los videos se comportan como en el juego base */
const cineH = {
  bg: null, ov: null, visto: false, cargando: false, n: 0,
  reset() {
    this.n++;
    this.ov?.();
    if (this.bg) { this.bg.pause(); URL.revokeObjectURL(this.bg.src); this.bg = null; }
    this.visto = this.cargando = false;
  },
  async video(k) {
    const f = await dbGet(cineKey(k)).catch(() => null);
    if (!f) return null;
    const v = document.createElement('video');
    v.playsInline = true;
    v.preload = 'auto';
    v.src = URL.createObjectURL(f);
    return v;
  },
  /* lo llama start(): la primera vez carga el fondo y pone la cinemática inicial */
  antes() {
    if (mode !== 'h' || !testing || this.visto) return false;
    if (this.cargando) return true;
    this.cargando = true;
    const n = this.n;
    (async () => {
      const bg = await this.video('bg');
      if (n !== this.n) return;
      if (bg) {
        bg.muted = bg.loop = true;
        bg.onloadeddata = bg.onseeked = () => dirty = true;
        this.bg = bg;
      }
      if (cur <= 0) await this.cine('ini');
      if (n !== this.n) return;
      this.visto = true;
      this.cargando = false;
      start();
    })();
    return true;
  },
  /* cinemática a pantalla completa, dentro del escenario (gira con él) */
  async cine(k) {
    const v = await this.video(k);
    if (!v) return;
    await new Promise(ok => {
      const ov = el(st, 'div');
      ov.style.cssText = 'position:absolute;inset:0;z-index:20;background:#000';
      v.style.cssText = 'width:100%;height:100%;object-fit:contain';
      ov.append(v);
      const fin = () => { v.pause(); URL.revokeObjectURL(v.src); ov.remove(); this.ov = null; ok(); };
      this.ov = fin;
      v.onended = v.onerror = fin;
      btn(ov, 'Saltar ⏭', fin).style.cssText = 'position:absolute;right:12px;bottom:12px;min-height:44px';
      v.play().catch(() => { v.muted = true; v.play().catch(fin); });
    });
  },
  /* video de fondo: tapa escenario y personajes, debajo de flechas y barra */
  pintar(c) {
    const v = this.bg;
    if (!v) return;
    let on = true;
    for (const q of past()) if (q.e === 'ChVideoBg') on = String(q.v?.on) !== '0';
    if (!on || cur < 0 || !playing) v.pause();
    if (!on || cur < 0 || !v.videoWidth) return;
    const t = cur / 1000 % v.duration || 0;
    if (Math.abs(v.currentTime - t) > .3) v.currentTime = t;
    if (playing) { v.playbackRate = rate; if (v.paused) v.play().catch(() => { }); }
    const W = SW / K, H = SH / K, e = Math.min(W / v.videoWidth, H / v.videoHeight),
      w = v.videoWidth * e, h = v.videoHeight * e;
    c.fillStyle = '#000';
    c.fillRect(-OX, -OT, W, H);
    c.drawImage(v, -OX + (W - w) / 2, -OT + (H - h) / 2, w, h);
  }
};
