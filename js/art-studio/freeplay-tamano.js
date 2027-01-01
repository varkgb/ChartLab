/* ---------- tamaño del icono de Freeplay ---------- */
async function lienzoFree(e, a) {
  const
    S = Math.round(32 * a.s),
    L = Math.max(32, S),
    im = await createImageBitmap(new Blob([await square(e.free || e.icon, S, !e.free)])),
    c = document.createElement('canvas');
  c.width = L + Math.max(0, a.x);
  c.height = L + Math.max(0, a.y);
  c.getContext('2d').drawImage(im, a.x + (L - S) / 2, a.y + (L - S) / 2);
  return c
}
async function escalarFree(e) {
  const
    s = e.freeAdj?.s || 1,
    A = e.freeAnim,
    im = await createImageBitmap(A.png),
    c = document.createElement('canvas');
  c.width = Math.round(im.width * s);
  c.height = Math.round(im.height * s);
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.drawImage(im, 0, 0, c.width, c.height);
  return {
    png: await pngBytes(await cvBlob(c)),
    xml: A.xml.replace(/\b(x|y|width|height|frameX|frameY|frameWidth|frameHeight)="(-?[\d.]+)"/g, (m, k, v) => `${k}="${Math.round(v * s)}"`)  
}
}
function freeSize(k, volver) {
  const e = ent(k);
  full('Tamaño en Freeplay', box => {
    if (!e.free && !e.freeAnim) {
      el(box, 'div', 'Primero importa un icono de Freeplay (no se usa el de la barra de vida).');
      btn(box, 'Volver', volver, 'main');
      return;
    }
    const a = { s: 1, x: 0, y: 0, ...e.freeAdj }, cn = el(box, 'canvas'), c = cn.getContext('2d');
    cn.width = 320;
    cn.height = 130;
    cn.style.cssText = 'width:100%;height:auto;aspect-ratio:32/13;flex:none';
    /* la imagen se decodifica una sola vez: los controles responden al instante */
    let im;
    const cuadro = e.freeAnim && parseAtlas(e.freeAnim.xml)[0];
    const pintar = () => {
      if (!im) return;
      c.imageSmoothingEnabled = false;
      /* Misma fila que freeplay del juego */
      c.fillStyle = '#0d0a18';
      c.fillRect(0, 0, 320, 130);
      c.fillStyle = '#1a2740';
      c.fillRect(8, 30, 304, 70);
      c.strokeStyle = '#3af';
      c.lineWidth = 2;
      c.strokeRect(8, 30, 304, 70);
      if (cuadro) {
        const { x, y, w, h } = cuadro, z = 2 * a.s;
        const dw = w * z, dh = h * z;
        c.drawImage(im, x, y, w, h, 18, 30 + (70 - dh) / 2, dw, dh);
        c.fillStyle = '#9fe8ff';
        c.font = 'bold 18px monospace';
        c.fillText(String(songName() || e.name || '').slice(0, 16), 18 + dw + 10, 72, 170);
        return;
      }
      const S = 32 * a.s, m = (Math.max(32, S) - S) / 2;
      c.save();
      c.beginPath();
      c.rect(10, 20, 310, 110);
      c.clip();
      c.drawImage(im, 10 + 2 * (a.x + m), 20 + 2 * (a.y + m), 2 * S, 2 * S);
      c.restore();
      c.fillStyle = '#9fe8ff';
      c.font = 'bold 18px monospace';
      c.fillText(String(songName() || e.name || '').slice(0, 16), 100, 72, 180);
    };
    (async () => {
      im = await createImageBitmap(e.freeAnim ? e.freeAnim.png : new Blob([await square(e.free, 128, false)]));
      pintar()
    })();
    for (const [p, t, min, max, step] of [['s', 'Tamaño', .25, 3, .05], ['x', 'Mover a los lados', -16, 32, 1], ['y', 'Mover arriba/abajo', -16, 32, 1]]) {
      if (e.freeAnim && p !== 's') continue;
      el(box, 'div', t);
      const i = el(box, 'input');
      i.type = 'range';
      i.min = min;
      i.max = max;
      i.step = step;
      i.value = a[p];
      i.oninput = () => {
        a[p] = +i.value;
        pintar()      
}
    }
    btn(box, '💾 Guardar', async () => {
      e.freeAdj = a;
      await saveScene();
      volver()    
}, 'main');
    btn(box, 'Volver', volver)
  })
}
