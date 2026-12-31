/* ---------- dificultades, estrellas y Pico Mix de cada canción ---------- */
const
  BASE = ['easy', 'normal', 'hard'],
  ERECT = ['erect', 'nightmare'],
  ESTRELLAS = { easy: 2, normal: 3, hard: 4, erect: 7, nightmare: 9 };
/* lo que aún no se ha elegido: fácil/medio/difícil encendidas; erect y nightmare solo si ya tienen flechas */
function cfgOf(q, n) {
  const c = q?.cfg || {};
  return {
    difs: Object.fromEntries(DIFS.map(k => [k, c.difs?.[k] ?? (BASE.includes(k) || !!n?.[k]?.length)])),
    stars: { ...ESTRELLAS, ...c.stars },
    pico: c.pico || 'no'  
}
}
const
  dibujoEstrellas = n => n ? '★'.repeat(Math.min(n, 10)) + (n > 10 ? ' ' + '🔥'.repeat(n - 10) : '') : 'sin estrellas';

async function difsMenu(seguir, volver) {
  stop();
  save();
  const datos = [];
  for (const q of mod.songs) datos.push({ q, n: (q.id === mod.cur ? notes : (await dbGet('song-' + q.id))?.notes) || {} });
  full('Dificultades y estrellas', (box, close) => {
    el(box, 'div', 'Marca las dificultades de cada canción y pon sus estrellas (0 a 20). De la 11 a la 20 salen en llamas.');
    const msg = el(box, 'div', '');
    msg.setAttribute('role', 'alert');
    for (const { q, n } of datos) {
      const c = cfgOf(q, n), guardar = () => {
        q.cfg = c;
        save()      
}, d = el(box, 'details', null, 'mod');
      d.open = datos.length < 3 || q.id === mod.cur;
      el(d, 'summary', q.name);
      for (const k of DIFS) {
        const fila = el(d, 'div', null, 'dfila'), l = el(fila, 'label'), chk = el(l, 'input');
        chk.type = 'checkbox';
        chk.checked = c.difs[k];
        l.append(' ' + ES[k] + (n[k]?.length ? ` (${n[k].length} flechas)` : ' (sin flechas: copia otra)'));
        chk.onchange = () => {
          c.difs[k] = chk.checked;
          guardar()        
};
        const s = el(d, 'div', null, 'dfila'), v = el(s, 'span', null, 'estrellas');
        const
          pintar = () => {
            v.textContent = `${c.stars[k]}  ${dibujoEstrellas(c.stars[k])}`;
            v.classList.toggle('llamas', c.stars[k] > 10)
          };
        const paso = x => () => {
          c.stars[k] = Math.max(0, Math.min(20, c.stars[k] + x));
          guardar();
          pintar()        
};
        btn(s, '➖', paso(-1));
        s.append(v);
        btn(s, '➕', paso(1));
        pintar()
      }
      const
        p = sel_(d, 'Pico Mix', [
          ['no', 'No'],
          ['solo', 'Solo Pico: sale al elegir a Pico'],
          ['both', 'BF y Pico: añade la versión Pico Mix']], c.pico);
      const
        nota = el(d, 'small'),
        explica = () => nota.textContent = p.value === 'solo' ? 'El jugador será Pico. Si importaste tu propio jugador, se registra como personaje de Pico.' : p.value === 'both' ? 'La versión de Pico usa este mismo chart. Puedes cargarle otra música en 🎵 Audio.' : '';
      p.onchange = () => {
        c.pico = p.value;
        guardar();
        explica()      
};
      explica()
    }
    const
      revisar = () => {
        const mal = datos.find(({ q, n }) => !BASE.some(k => cfgOf(q, n).difs[k]));
        if (mal) {
          msg.textContent = `"${mal.q.name}" necesita al menos Fácil, Medio o Difícil.`;
          box.scrollTop = 0;
          return false
        }
        for (const { q, n } of datos) q.cfg = cfgOf(q, n);
        save();
        return true
      };
    if (seguir) btn(box, '💾 Continuar y guardar ZIP', () => {
      if (revisar()) {
        close();
        seguir()      
}    
}, 'main');
    btn(box, '✔ Listo', () => {
      if (revisar()) {
        close();
        volver?.()      
}    
}, seguir ? '' : 'main')
  })
}

/* antes de guardar el ZIP se eligen dificultades y estrellas */
{
  const siguiente = saveZip;
  saveZip = async () => mod.folder ? difsMenu(() => siguiente()) : siguiente()
}

