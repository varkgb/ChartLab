/* ---------- cinemáticas ---------- */
const CINE = [['ini', 'Al principio'], ['fin', 'Al final']];
function cineMenu() {
  full('Cinemáticas (.mp4)', box => {
    for (const [k, t] of CINE) {
      fileIn(box, t, async f => {
        if (!/\.mp4$/i.test(f.name)) throw Error('Elige un video .mp4');
        await dbPut(`cine-${mod.cur}-${k}`, f);
        say('Cinemática guardada')
      });
      btn(box, 'Quitar: ' + t, async () => {
        await dbPut(`cine-${mod.cur}-${k}`, null);
        say('Quitada')      
})
    }
    btn(box, '✔ Listo', closeModal, 'main')
  })
}
async function cineExport(add, sn) {
  const hay = {};
  for (const [k] of CINE) {
    const f = await dbGet(`cine-${mod.cur}-${k}`);
    if (f) {
      hay[k] = 1;
      add(`videos/${sn}-${k}.mp4`, new Uint8Array(await f.arrayBuffer()))    
}
  }
  if (!hay.ini && !hay.fin) return;
  add(`scripts/${sn}-cine.hxc`, enc(`import funkin.Paths;
import funkin.modding.module.Module;
import funkin.play.PlayState;
import funkin.play.cutscene.VideoCutscene;
import funkin.play.cutscene.VideoCutscene.CutsceneType;

class Cine${sn.replace(/[^a-z0-9]/g, '')} extends Module {
  var vistoIni = null;
  var vistoFin = null;
  function new() { super("${sn}-cine"); }
  function esta() { var g = PlayState.instance; return g != null && g.currentSong != null && g.currentSong.id == "${sn}"; }
  override function onCountdownStart(event) {
    super.onCountdownStart(event);
    if (!${!!hay.ini} || !esta() || vistoIni == PlayState.instance) return;
    vistoIni = PlayState.instance;
    event.cancel();
    VideoCutscene.play(Paths.videos("${sn}-ini"), CutsceneType.STARTING);
  }
  override function onSongEnd(event) {
    super.onSongEnd(event);
    if (!${!!hay.fin} || !esta() || vistoFin == PlayState.instance) return;
    vistoFin = PlayState.instance;
    event.cancel();
    VideoCutscene.play(Paths.videos("${sn}-fin"), CutsceneType.ENDING);
  }
}
`))
}

