async function pngBytes(blob) {
  const b = new Uint8Array(await blob.arrayBuffer());
  if (b[0] === 137 && b[1] === 80) return b;
  const i = await createImageBitmap(blob), c = document.createElement('canvas');
  c.width = i.width;
  c.height = i.height;
  c.getContext('2d').drawImage(i, 0, 0);
  return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer())
}

function pick(fr, res) {
  for (const re of res) {
    const b = bases(fr).find(n => re.test(n.trim()));
    if (b !== undefined) return { prefix: b, f: fr.filter(f => f.name.replace(/\d+$/, '') === b) }
  }
  return null
}

function paint(x, img, f, cx, cy, k) {
  x.save();
  x.translate(cx - f.fw * k / 2, cy - f.fh * k / 2);
  x.scale(k, k);
  x.translate(-f.fx, -f.fy);
  if (f.rot) {
    x.translate(0, f.w);
    x.rotate(-Math.PI / 2)  
}
  x.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  x.restore()
}

function sprites(s) {
  const r = Math.min(devicePixelRatio || 1, 1.5), S = s * 1.6;
  G = s;
  spr = [];
  for (let i = 0; i < 16; i++) {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(S * r);
    const x = c.getContext('2d');
    x.scale(r, r);
    const d = i % 4, group = i >> 2, state = [null, 'Static', 'Press', 'Confirm'][group];
    let done_ = false;
    const aj = { s: 1, x: 0, y: 0, ...scene.arrows?.aj?.[group ? 'strum' : 'note'] }, cx = S / 2 + aj.x * s / 100, cy = S / 2 + aj.y * s / 100;
    if (!group && skin.note?.d[d]) {
      const f = skin.note.d[d].f[0];
      paint(x, skin.note.img, f, cx, cy, aj.s * s * .85 / Math.max(f.fw, f.fh));
      done_ = true    
}
    if (group && skin.strum?.d[d].Static) {
      const
        set = skin.strum.d[d],
        base = set.Static.f[0],
        a = set[state] || set.Static,
        f = a.f[state === 'Static' ? 0 : Math.min(1, a.f.length - 1)];
      paint(x, skin.strum.img, f, cx, cy, aj.s * s * .85 / Math.max(base.fw, base.fh));
      done_ = true
    }
    if (!done_) arrow(x, S / 2, S / 2, s * .94, d, group !== 1);
    spr.push(c)
  }
}

function holdTail(c, d, x, a, b, z) {
  const len = Math.abs(b - a);
  if (len < 1) return;
  c.save();
  c.globalAlpha = .7;
  c.translate(x, a);
  if (b < a) c.scale(1, -1);
  const h = skin.hold;
  if (h) {
    const cw = h.img.width / 8, w = z * .36, end = Math.min(len, h.img.height * w / cw);
    if (len > end) c.drawImage(h.img, d * 2 * cw, 0, cw, h.img.height, -w / 2, 0, w, len - end);
    c.drawImage(h.img, (d * 2 + 1) * cw, 0, cw, h.img.height, -w / 2, len - end, w, end)
  }
  else {
    c.fillStyle = COL[d];
    c.fillRect(-z * .12, 0, z * .24, len)  
}
  c.restore()
}

