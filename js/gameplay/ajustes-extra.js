/* ajuste de flechas importadas, sonidos de notas dañinas y audio ya mezclado */
const sonidos = {};
const cargarSonido = async k => {
  const f = await dbGet('snd-' + k);
  if (!f) return;
  const u8 = new Uint8Array(await f.arrayBuffer());
  if (sonidos[k]) URL.revokeObjectURL(sonidos[k].url);
  sonidos[k] = { u8, url: URL.createObjectURL(f), ogg: /\.ogg$/i.test(f.name) };
};
['instakill', 'hurt'].forEach(k => cargarSonido(k).catch(() => { }));
const sonarNota = k => { if (sonidos[k]) new Audio(sonidos[k].url).play().catch(() => { }); };

function extrasAudio(box) {
  const campo = (t, fn) => {
    el(box, 'b', t);
    const i = el(box, 'input');
    Object.assign(i, { type: 'file', accept: 'audio/*,.ogg' });
    i.onchange = () => i.files[0] && fn(i.files[0]).then(() => say('✅ ' + i.files[0].name), e => say('⚠ No se pudo: ' + e.message));
  };
  campo('🎛 ¿El instrumental ya trae las voces? Elige aquí', async f => {
    const g = new File([f], 'junto ' + f.name, { type: f.type }), a = await g.arrayBuffer();
    ac = ac || new AudioContext();
    const buf = await decodificar(a.slice(0));
    stop();
    pistas.inst = { buf, name: g.name, ogg: /\.ogg$/i.test(f.name) ? new Uint8Array(a) : null };
    keepAudio('inst', g);
    for (const k of ['voices', 'foe']) { delete pistas[k]; await dbPut(`aud-${mod.cur}-${k}`, null); }
    fit();
  });
  for (const k in KINDS) campo(`Sonido de ${KINDS[k]} (.ogg para exportar)`, async f => { await dbPut('snd-' + k, f); await cargarSonido(k); });
}

function ajustarFlechas() {
  const A = scene.arrows;
  if (!A) return say('Primero importa tus flechas.');
  ventana('🎯 Ajustar flechas', box => {
    const sel = el(box, 'select');
    el(sel, 'option', 'Notas').value = 'note';
    el(sel, 'option', 'Receptores').value = 'strum';
    const cv = el(box, 'canvas');
    cv.width = 320; cv.height = 110; cv.style.width = '100%';
    const aj = () => ((A.aj ||= {})[sel.value] ||= { s: 1, x: 0, y: 0 });
    const pintar = () => {
      sprites(G);
      const c = cv.getContext('2d'), nota = sel.value === 'note';
      c.clearRect(0, 0, 320, 110);
      for (let d = 0; d < 4; d++) {
        const x = 40 + d * 80;
        c.globalAlpha = .4; arrow(c, x, 55, 56, d, nota); /* flecha de guía */
        c.globalAlpha = .9; c.drawImage(spr[(nota ? 0 : 4) + d], x - 48, 7, 96, 96);
      }
      dirty = true;
    };
    const controles = [['Tamaño', 's', .6, 1.7, .05], ['Mover a los lados', 'x', -30, 30, 1], ['Mover arriba o abajo', 'y', -30, 30, 1]].map(([t, k, min, max, step]) => {
      el(box, 'div', t);
      const r = el(box, 'input');
      Object.assign(r, { type: 'range', min, max, step });
      r.style.width = '100%';
      r.oninput = () => { aj()[k] = +r.value; pintar(); };
      r.onchange = () => saveScene();
      return [r, k];
    });
    sel.onchange = () => { controles.forEach(([r, k]) => r.value = aj()[k]); pintar(); };
    sel.onchange();
  });
}
