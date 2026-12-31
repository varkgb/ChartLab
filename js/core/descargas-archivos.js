function crc(b) {
  let c = ~0;
  for (const x of b) {
    c ^= x;
    for (let k = 0; k < 8; k++)c = c >>> 1 ^ (0xEDB88320 & -(c & 1))  
}
  return ~c >>> 0
}

async function give(blob, file, note) {
  try {
    if (dl) {
      await dl.save({ filename: file.endsWith('.zip') ? file : file + '.zip', data: blob });
      say('Guardado. ' + (file.endsWith('.zip') ? '' : 'Renómbralo quitando “.zip”. ') + note)
    }
    else {
      const a = document.createElement('a');
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = file;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000); // suelta el ZIP
      say('Exportado ' + file + '. ' + note)
    }
  }
  catch (x) {
    say('No se guardó. Intenta de nuevo o abre la página en Chrome.')  
}
}

function detect(name, list) {
  const
    ok = (yes, no) => list.filter(n => {
      const w = words(n);
      return yes.test(w) && !(no && no.test(w))    
}).sort((a, b) => a.length - b.length)[0];
  if (name === 'idle') return ok(/idle|danc/i, EXTRA);
  if (name === 'firstDeath') return ok(/dies|first ?death|\bdeath\b|\bdead\b/i, /loop|confirm|retry|fake/i);
  if (name === 'deathLoop') return ok(/(dead|death|dies|retry).*loop|loop.*(dead|death)/i, /confirm/i);
  if (name === 'deathConfirm') return ok(/(dead|death|retry).*(confirm|end)|confirm.*(dead|death)/i);
  const d = ['left', 'down', 'up', 'right'][SING.indexOf(name)];
  if (d) return ok(new RegExp('(\\b|note|sing)' + d + '\\b', 'i'), new RegExp(EXTRA.source + '|danc', 'i'))
}

const turnoMedia = new Map();
const firmaMedia = e => JSON.stringify([e.kind, e.id, e.png.size, e.xml, e.json,
  Object.entries(e.moves || {}).map(([k, v]) => [k, v.prefix, v.png?.size, v.xml])]);

async function prepare(e) {
  if (e.icon) try {
    const nuevo = await createImageBitmap(e.icon);
    icons[e.kind]?.close();
    icons[e.kind] = nuevo
  } catch (x) { }
  if (!e.png) return;
  const turno = (turnoMedia.get(e.uid) || 0) + 1;
  turnoMedia.set(e.uid, turno);
  const hojas = new Map();
  try {
    const firma = firmaMedia(e);
    let m = media.get(e.uid);
    /* si las hojas no cambiaron (p. ej. al deshacer) no se vuelve a decodificar */
    if (m?.firma !== firma) {
      const img = await createImageBitmap(e.png), frames = e.xml ? parseAtlas(e.xml) : [];
      hojas.set(e.png, img);
      m = { img, firma, anims: frames.length ? animations(e, frames) : [] };
      await applyMoves(e, m, hojas);
      if (isChar(e) && frames.length) addExtras(e, m, frames);
      for (const a of m.anims) a.base = a.offsets;
      const usadas = new Set([m.img, ...m.anims.map(a => a.img)]);
      for (const b of hojas.values()) if (!usadas.has(b)) b.close();
      if (turnoMedia.get(e.uid) !== turno) return MediaMap.cerrar(m);
      media.set(e.uid, m)
    }
    for (const a of m.anims) a.offsets = [...(e.off?.[a.name] || a.base)];
  } catch (x) {
    hojas.forEach(b => b.close());
    media.delete(e.uid);
    say('No pude leer la imagen de ' + e.name)
  }
}

