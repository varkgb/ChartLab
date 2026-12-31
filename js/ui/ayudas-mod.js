function refresh() {
  const sl = $('song');
  sl.textContent = '';
  mod.songs.forEach((q, i) => {
    el(sl, 'option', `${i + 1}. ${q.name}`).value = q.id  
});
  sl.value = mod.cur;
  $('mod').textContent = '📁 ' + (mod.folder || 'Nuevo mod')
}

async function titlePng(text) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 600;
  c.height = 100;
  x.font = 'bold 64px system-ui';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineWidth = 10;
  x.strokeStyle = '#000';
  x.fillStyle = '#fff';
  x.strokeText(text, 300, 50, 580);
  x.fillText(text, 300, 50, 580);
  return new Uint8Array(await (await new Promise(r => c.toBlob(r))).arrayBuffer())
}

function fileIn(box, label, done, multi) {
  el(box, 'div', label);
  const i = el(box, 'input');
  i.type = 'file';
  i.multiple = !!multi;
  const m = el(box, 'div', '');
  i.onchange = async () => {
    if (!i.files.length) return;
    m.textContent = 'Cargando…';
    try {
      await done(multi ? [...i.files] : i.files[0]);
      m.textContent = '✅ Listo'    
} catch (e) {
      m.textContent = e.message || 'No pude leer ese archivo.'    
}
  }
}

async function pack(items) {
  const imgs = [];
  for (const q of items) imgs.push({ name: q.name, img: await createImageBitmap(await toPng(q.file)) });
  const
    cw = Math.max(...imgs.map(q => q.img.width)),
    ch = Math.max(...imgs.map(q => q.img.height)),
    cols = Math.ceil(Math.sqrt(imgs.length)),
    c = document.createElement('canvas');
  c.width = cols * (cw + 2);
  c.height = Math.ceil(imgs.length / cols) * (ch + 2);
  if (c.width > 8192 || c.height > 8192) throw Error('Son imágenes muy grandes para una sola hoja. Usa menos o más pequeñas.');
  const x = c.getContext('2d');
  let xml = '';
  imgs.forEach((q, i) => {
    const
      px = i % cols * (cw + 2),
      py = Math.floor(i / cols) * (ch + 2),
      dx = Math.floor((cw - q.img.width) / 2),
      dy = ch - q.img.height;
    x.drawImage(q.img, px + dx, py + dy);
    xml += `<SubTexture name="${esc(q.name)}" x="${px}" y="${py}" width="${cw}" height="${ch}"/>\n`
  });
  imgs.forEach(q => q.img.close()); // ya están en la hoja
  return {
    png: await cvBlob(c),
    xml: `<?xml version="1.0" encoding="utf-8"?>\n<TextureAtlas imagePath="sheet.png">\n${xml}</TextureAtlas>`  
}
}

async function probar(t) {
  closeModal();
  stop();
  from = Math.max(0, t - 2000);
  await openStage();
  closeModal();
  reset();
  start()
}

function propHidden(e) {
  let h = false;
  if (testing) for (const q of past()) if (q.e === 'ChProp' && q.v.name === e.id) h = q.v.show !== '1';
  return h
}

async function kindFiles(add, used) {
  const wid = slug(mod.folder) || 'semana';
  for (const k of used) {
    let style = '';
    const s = mod.special?.[k];
    if (s) {
      style = wid + '-' + k;
      const
        img = await createImageBitmap(s.png),
        fr = s.xml ? parseAtlas(s.xml) : [],
        T = noteTex[k],
        path = `noteskins/${style}/notes`;
      add(`shared/images/${path}.png`, await pngBytes(s.png));
      add(`shared/images/${path}.xml`, enc(s.xml || `<?xml version="1.0" encoding="utf-8"?>\n<TextureAtlas imagePath="notes.png"><SubTexture name="n0000" x="0" y="0" width="${img.width}" height="${img.height}"/></TextureAtlas>`));
      add(`data/notestyles/${style}.json`, enc({
        version: '1.1.0',
        name: style,
        author: 'Yo',
        fallback: 'funkin',
        assets: {
          note: {
            assetPath: 'shared:' + path,
            scale: +(125 / Math.max(T.d[0].w, T.d[0].h) * ((mod.specialCfg && mod.specialCfg[k]?.scale) || 1)).toFixed(3), /* mismo tamaño que en la prueba de ModLab */
            data: Object.fromEntries(DN.map((w, i) => [w, { prefix: fr.length ? T.d[i].name.replace(/\d+$/, '') : 'n' }]))          
}        
}      
}))
    }
    if (sonidos[k]?.ogg) add(`sounds/${wid}-${k}.ogg`, sonidos[k].u8);
    const cfg = (mod.specialCfg && mod.specialCfg[k]) || {};
    const healthChange = k === 'hurt' ? -((cfg.dano ?? 20) / 50) : -2;
    add(`scripts/notekinds/${wid}-${k}.hxc`, enc(`import funkin.play.notes.notekind.NoteKind;
import funkin.audio.FunkinSound;
import funkin.Paths;

class ${k === 'hurt' ? 'Dano' : 'InstaKill'}Kind extends NoteKind {
  function new() { super("${k}", "${KINDS[k]}"${style ? `, "${style}"` : ''}); }
  override function onNoteHit(event) { event.healthChange = ${healthChange};${sonidos[k]?.ogg ? ` FunkinSound.playOnce(Paths.sound("${wid}-${k}"));` : ''} }
  override function onNoteMiss(event) { event.cancelEvent(); }
}
`))
  }
}

async function square(blob, size, half) {
  const
    i = await createImageBitmap(blob),
    w = half && i.width >= i.height * 1.5 ? i.width / 2 : i.width,
    c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d'), k = size / Math.max(w, i.height);
  x.imageSmoothingEnabled = size > 64;
  x.drawImage(i, 0, 0, w, i.height, (size - w * k) / 2, (size - i.height * k) / 2, w * k, i.height * k);
  return new Uint8Array(await (await cvBlob(c)).arrayBuffer())
}

async function goSlot(db, s) {
  s.active = db;
  await setSlots(s);
  try {
    localStorage.removeItem('fnf')  
} catch (e) { }
  location.reload()
}

function spriteMaker() {
  const got = {};
  full('Crear sprites + XML', (box, close) => {
    el(box, 'div', 'Elige los dibujos de cada animación (un PNG por cuadro, nombrados en orden: 1, 2, 3…).');
    for (const [k, t] of [
      ['idle', 'Parado'],
      ['singLEFT', 'Izquierda'],
      ['singDOWN', 'Abajo'],
      ['singUP', 'Arriba'],
      ['singRIGHT', 'Derecha'],
      ['hey', 'Extra (hey)']]) fileIn(box, t, async fs => got[k] = fs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })), true);
    const nm = field(box, 'Nombre del personaje', 'mi-personaje'), msg = el(box, 'div', '');
    btn(box, '🧩 Crear y descargar', async () => {
      const
        items = Object.entries(got).flatMap(([k, fs]) => fs.map((file, i) => ({ name: k + String(i).padStart(4, '0'), file })));
      if (!got.idle) return msg.textContent = 'Falta "Parado".';
      try {
        const r = await pack(items), id = slug(nm.value) || 'personaje';
        await give(zip([
          [id + '.png', new Uint8Array(await r.png.arrayBuffer())],
          [id + '.xml', enc(r.xml.replace('sheet.png', id + '.png'))]]), id + '-sprites.zip', 'Descomprímelo e impórtalo en Personajes.');
        msg.textContent = '✅ Descargado.'
      } catch (e) {
        msg.textContent = e.message      
}
    }, 'main');
    btn(box, 'Cerrar', close)
  })
}
