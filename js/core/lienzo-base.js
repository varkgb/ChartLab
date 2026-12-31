function snapshot() {
  hist.push([$('dif').value, JSON.stringify(list())]);
  if (hist.length > 60) hist.shift()
}

function arrow(c, x, y, s, d, fill) {
  c.save();
  c.translate(x, y);
  c.rotate(ANG[d]);
  c.beginPath();
  [[.45, 0], [0, -.45], [0, -.2], [-.4, -.2], [-.4, .2], [0, .2], [0, .45]].forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s));
  c.closePath();
  c.fillStyle = fill ? COL[d] : '#4a4263';
  c.fill();
  c.strokeStyle = '#fff';
  c.lineWidth = 1.5;
  c.stroke();
  c.restore()
}

function resize() {
  W = cv.clientWidth;
  H = cv.clientHeight;
  const r = Math.min(devicePixelRatio || 1, 1.5);
  cv.width = Math.round(W * r);
  cv.height = Math.round(H * r);
  g.setTransform(r, 0, 0, r, 0, 0);
  G = null;
  dirty = true
}

function first(L, t) {
  let a = 0, b = L.length;
  while (a < b) {
    const m = a + b >> 1;
    L[m].t < t ? a = m + 1 : b = m  
}
  return a
}

