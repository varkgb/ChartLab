/* ---------- GIF / XML+PNG -> hoja con XML (iconos de Freeplay e imágenes del menú) ---------- */
const
  lienzo = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c
  };
async function gifCuadros(file) {
  if (!window.ImageDecoder) throw Error('Este navegador no puede leer GIF animados. Abre la página en Chrome, o usa XML + PNG.');
  const d = new ImageDecoder({ data: await file.arrayBuffer(), type: 'image/gif' });
  await d.tracks.ready;
  await d.completed;
  const n = d.tracks.selectedTrack.frameCount, out = [];
  let us = 0;
  if (n > 120) throw Error('Ese GIF tiene demasiados cuadros (máximo 120).');
  for (let i = 0; i < n; i++) {
    const { image } = await d.decode({ frameIndex: i });
    const c = lienzo(image.displayWidth, image.displayHeight);
    c.getContext('2d').drawImage(image, 0, 0);
    us += image.duration || 100000;
    image.close();
    out.push(c)
  }
  d.close();
  return { cuadros: out, fps: Math.max(1, Math.min(60, Math.round(n * 1e6 / us))) }
}
/* recorta un cuadro del atlas en su tamaño completo (respeta frameX/Y y rotated) */
function cuadroDe(img, f) {
  const c = lienzo(f.fw, f.fh), x = c.getContext('2d');
  x.translate(-f.fx, -f.fy);
  if (f.rot) {
    x.translate(0, f.w);
    x.rotate(-Math.PI / 2)  
}
  x.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  return c
}
/* anims: {nombre:[lienzos]}; max = lado mayor permitido (0 = original) */
async function hojaDe(anims, max) {
  const
    todos = Object.values(anims).flat(),
    mw = Math.max(...todos.map(c => c.width)),
    mh = Math.max(...todos.map(c => c.height));
  const
    k = max ? Math.min(1, max / Math.max(mw, mh)) : 1,
    cw = Math.max(1, Math.round(mw * k)),
    ch = Math.max(1, Math.round(mh * k)),
    cols = Math.ceil(Math.sqrt(todos.length)),
    hoja = lienzo(cols * (cw + 2), Math.ceil(todos.length / cols) * (ch + 2));
  if (hoja.width > 4096 || hoja.height > 4096) throw Error('La animación es muy grande. Elige un tamaño menor o usa menos cuadros.');
  const x = hoja.getContext('2d');
  x.imageSmoothingEnabled = false;
  let i = 0, xml = '';
  for (const [n, l] of Object.entries(anims)) l.forEach((c, j) => {
    const
      px = i % cols * (cw + 2),
      py = Math.floor(i / cols) * (ch + 2),
      w = Math.round(c.width * k),
      h = Math.round(c.height * k);
    x.drawImage(c, px + Math.floor((cw - w) / 2), py + ch - h, w, h);
    xml += `<SubTexture name="${n}${String(j).padStart(4, '0')}" x="${px}" y="${py}" width="${cw}" height="${ch}"/>\n`;
    i++
  });
  return {
    png: await cvBlob(hoja),
    xml: `<?xml version="1.0" encoding="utf-8"?>\n<TextureAtlas imagePath="sheet.png">\n${xml}</TextureAtlas>`  
}
}

const
  MOMENTOS = [
    ['idle', 'Quieto en la lista (inicio)'],
    ['confirm', 'Al elegir la canción'],
    ['confirm-hold', 'Al final (se queda así)']];
const
  porDefecto = { idle: /idle/i, confirm: /confirm(?!.*hold)|select|press/i, 'confirm-hold': /hold|loop|end/i };
async function armarIcono(src) {
  const anims = {};
  let fps = 10;
  const
    img = src.sheet?.png && await createImageBitmap(src.sheet.png),
    fr = src.sheet?.xml ? parseAtlas(src.sheet.xml) : [],
    nombres = bases(fr);
  for (const [m] of MOMENTOS) {
    if (src.gifs?.[m]) {
      const g = await gifCuadros(src.gifs[m]);
      anims[m] = g.cuadros;
      if (m === 'idle' || !src.gifs.idle) fps = g.fps    
}
    else if (img && fr.length) {
      const pre = src.pick?.[m] ?? nombres.find(n => porDefecto[m].test(n)) ?? (m === 'idle' ? nombres[0] : '');
      const l = fr.filter(f => baseName(f) === pre);
      if (l.length) anims[m] = l.map(f => cuadroDe(img, f))
    }
  }
  if (!anims.idle && img && !fr.length) {
    const c = lienzo(img.width, img.height);
    c.getContext('2d').drawImage(img, 0, 0);
    anims.idle = [c]  
}
  if (!anims.idle) return null;
  anims.confirm = anims.confirm || anims.idle;
  anims['confirm-hold'] = anims['confirm-hold'] || [anims.confirm.at(-1)];
  return { ...await hojaDe(anims, src.size ?? 32), fps }
}

function freeIconMenu(kind, volver) {
  const e = ent(kind), src = e.freeSrc || (e.freeSrc = { sheet: {}, gifs: {}, pick: {}, size: 32 });
  full('Icono de Freeplay: ' + e.name, (box) => {
    el(box, 'div', 'Es el icono pequeño junto a la canción. El juego usa el del enemigo.');
    if (!e.png) el(box, 'div', `⚠ "${e.id}" es un personaje del juego: este icono reemplazará el suyo en todas sus canciones.`);
    const cn = el(box, 'canvas'), x = cn.getContext('2d');
    cn.width = 320;
    cn.height = 160;
    cn.style.cssText = 'width:100%;max-width:320px;aspect-ratio:2;min-height:0;flex:none;image-rendering:pixelated';
    const fila = el(box, 'div', null, 'grid');
    let ver = 'idle', t0 = performance.now();
    for (const [m, t] of MOMENTOS) btn(fila, '▶ ' + t, () => {
      ver = m;
      t0 = performance.now()    
});
    const msg = el(box, 'div', '');
    const
      aplicar = async () => {
        const r = await armarIcono(src);
        if (r) e.freeAnim = r; else delete e.freeAnim;
        scene.custom = scene.custom || false;
        await saveScene()
      };
    const
      otra = async () => {
        try {
          await aplicar();
          freeIconMenu(kind, volver)        
} catch (x) {
          msg.textContent = x.message || 'No pude leer ese archivo.'        
}
      };
    if (e.freeAnim) (async () => {
      const img = await createImageBitmap(e.freeAnim.png), fr = parseAtlas(e.freeAnim.xml);
      const porAnim = {};
      for (const f of fr) {
        const b = baseName(f);
        (porAnim[b] || (porAnim[b] = [])).push(f);
      }
      let lastN = -1, lastVer = '';
      const tick = () => {
        if (!cn.isConnected) { try { img.close(); } catch (e) {} return; }
        let l = porAnim[ver] || [], n = Math.floor((performance.now() - t0) * e.freeAnim.fps / 1000);
        if (ver === 'confirm' && n >= l.length) {
          ver = 'confirm-hold';
          t0 = performance.now();
          n = 0;
          l = porAnim[ver] || [];
        }
        if (n === lastN && ver === lastVer) {
          requestAnimationFrame(tick);
          return;
        }
        lastN = n; lastVer = ver;
        const f = l[n % Math.max(1, l.length)];
        if (!f) { requestAnimationFrame(tick); return; }
        /* Previsualización estilo freeplay: fila oscura + icono a la izquierda + nombre */
        x.clearRect(0, 0, 320, 160);
        x.fillStyle = '#0d0a18';
        x.fillRect(0, 0, 320, 160);
        x.fillStyle = '#1a2740';
        x.fillRect(8, 40, 304, 70);
        x.strokeStyle = '#3af';
        x.lineWidth = 2;
        x.strokeRect(8, 40, 304, 70);
        x.imageSmoothingEnabled = false;
        const maxH = 56, sc = Math.min(2.2, maxH / Math.max(1, f.h), 72 / Math.max(1, f.w));
        const dw = f.w * sc, dh = f.h * sc;
        x.drawImage(img, f.x, f.y, f.w, f.h, 18, 40 + (70 - dh) / 2, dw, dh);
        x.fillStyle = '#9fe8ff';
        x.font = 'bold 20px monospace';
        x.fillText(String(e.name || e.id || 'Canción').slice(0, 18), 18 + dw + 12, 82, 180);
        x.fillStyle = '#667';
        x.font = '12px monospace';
        x.fillText('FREEPLAY', 250, 58);
        requestAnimationFrame(tick);
      };
      tick();
    })();
    el(box, 'b', 'Opción 1: GIF');
    for (const [m, t] of MOMENTOS) {
      fileIn(box, (src.gifs[m] ? '✅ ' : '') + 'GIF · ' + t, async f => {
        if (!/\.gif$/i.test(f.name)) throw Error('Elige un .gif');
        await gifCuadros(f);
        src.gifs = { ...src.gifs, [m]: f };
        await otra()
      });
      if (src.gifs[m]) btn(box, 'Quitar GIF · ' + t, () => {
        delete src.gifs[m];
        otra()      
})
    }
    el(box, 'b', 'Opción 2: XML + PNG o ASTC');
    fileIn(box, (src.sheet.png ? '✅ ' : '') + 'Imagen (.png o .astc)', async f => {
      src.sheet = { ...src.sheet, png: await asImage(f) };
      await otra()    
});
    fileIn(box, (src.sheet.xml ? '✅ ' : '') + 'XML', async f => {
      src.sheet = { ...src.sheet, xml: await f.text() };
      src.pick = {};
      await otra()    
});
    if (src.sheet.xml) {
      const nombres = bases(parseAtlas(src.sheet.xml));
      if (!nombres.length) el(box, 'div', 'Ese XML no tiene animaciones.');
      for (const [m, t] of MOMENTOS) {
        const
          s = sel_(box, 'Animación del XML · ' + t, [['', '(no usar)'], ...nombres.map(n => [n, n])], src.pick[m] ?? nombres.find(n => porDefecto[m].test(n)) ?? (m === 'idle' ? nombres[0] : ''));
        s.onchange = () => {
          src.pick[m] = s.value;
          otra()        
}
      }
    }
    const
      tam = sel_(box, 'Tamaño del icono', [
        ['32', '32 px (como el juego)'],
        ['48', '48 px'],
        ['64', '64 px'],
        ['96', '96 px (grande)'],
        ['128', '128 px (muy grande)'],
        ['0', 'Original']], String(src.size));
    tam.onchange = () => {
      src.size = +tam.value;
      otra()    
};
    if (e.freeAnim) btn(box, 'Quitar icono animado', async () => {
      delete e.freeAnim;
      delete e.freeSrc;
      await saveScene();
      freeIconMenu(kind, volver)    
});
    btn(box, '✔ Listo', volver, 'main')
  })
}
