/* Onda de audio del editor: picos precalculados (100 por segundo) */
(() => {
  const R = 100, cache = new WeakMap(), MODOS = ['no', 'Beats', 'Voces', 'ambos'];
  let modo = 0;
  try {
    modo = +localStorage.getItem('onda') & 3  
} catch (e) { }
  window.picos = buf => picos(buf);
  function picos(buf) {
    let p = cache.get(buf);
    if (p) return p;
    const n = Math.ceil(buf.duration * R), paso = buf.sampleRate / R;
    p = new Float32Array(n);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < n; i++) {
        const fin = Math.min(d.length, Math.floor((i + 1) * paso));
        let m = p[i];
        for (let j = Math.floor(i * paso); j < fin; j += 4) {
          const v = Math.abs(d[j]);
          if (v > m) m = v        
}
        p[i] = m
      }
    }
    let max = 0;
    for (const v of p) if (v > max) max = v;
    if (max) for (let i = 0; i < n; i++)p[i] /= max;
    cache.set(buf, p);
    return p
  }
  const
    marcas = new WeakMap(),
    golpes = buf => {
      let m = marcas.get(buf);
      if (m) return m;
      const q = analizar(buf);
      if (q.r) {
        marcas.set(buf, m = ataques(q.r, 1.1, 90));
        return m      
}
      if (!q.avisa) {
        q.avisa = 1;
        q.promesa.then(() => dirty = true, () => { })      
}
      return []
    };
  /* silueta suave (volumen) + una raya por cada ataque que oye el bot */
  function pintar(a, x, medio, color, Y0, px) {
    if (!a) return;
    const p = picos(a.buf), paso = 40, t0 = Math.floor((cur - Y0 / px) / paso) * paso;
    g.fillStyle = color;
    g.globalAlpha = .22;
    for (let t = Math.max(0, t0); (t - cur) * px + Y0 < H; t += paso) {
      let m = 0, n = 0;
      for (let i = Math.floor(t * R / 1000), f = Math.min(p.length, i + paso * R / 1000); i < f; i++) {
        m += p[i];
        n++      
}
      m = n ? m / n : 0;
      if (m > .08) g.fillRect(x - m * medio, Y0 + (t - cur) * px, m * medio * 2, paso * px + .5)
    }
    g.globalAlpha = .95;
    for (const o of golpes(a.buf)) {
      const y = Y0 + (o.t - cur) * px;
      if (y < 0 || y > H) continue;
      g.fillRect(x - medio, y - 1, medio * 2, 2);
      g.beginPath();
      g.arc(x - medio, y, 4, 0, 7);
      g.fill()
    }
  }
  window.drawOnda = (line, px) => {
    if (!modo) return;
    if (modo & 1) pintar(aud.inst, W / 2, W * .07, '#ffd23f', line, px);
    if (modo & 2) {
      pintar(aud.voices, aud.foe ? W * .75 : W / 2, W * .2, '#29d8ff', line, px);
      pintar(aud.foe, W / 4, W * .2, '#5dff9b', line, px)
    }
    g.globalAlpha = 1
  };
  const b = document.createElement('button');
  b.style.minHeight = '44px';
  const rotulo = () => b.textContent = '〰 Onda: ' + MODOS[modo];
  b.onclick = () => {
    modo = (modo + 1) % 4;
    try {
      localStorage.setItem('onda', modo)    
} catch (e) { }
    rotulo();
    dirty = true;
    if (modo && !(aud.inst || aud.voices || aud.foe)) say('Carga un audio en 🎵 Audio para ver la onda.')
  };
  rotulo();
  $('aud').after(b);
  dirty = true
})();
