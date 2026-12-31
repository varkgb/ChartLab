/* Apariencia: paletas, acento, fondo, tamaño de botones, estilo del menú y animaciones.
   Clave nueva: ml-apariencia. La imagen propia va en Cache Storage 'ml-fondo'. */
(() => {
  const K = 'ml-apariencia', D = { pal: 'morado', ac: '', bg: '#14122b', fondo: 'liso', tam: 'normal', menu: 'lista', anim: 'auto' };
  const r = document.documentElement;
  let a = { ...D }, url = null;
  try { Object.assign(a, JSON.parse(localStorage.getItem(K))) } catch (e) { }

  /* texto negro o blanco, el que dé más contraste sobre el color h */
  const sobre = h => {
    const [x, y, z] = [1, 3, 5].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 });
    return .2126 * x + .7152 * y + .0722 * z > .179 ? '#000000' : '#ffffff';
  };
  async function foto() {
    if (a.fondo !== 'propio' || url) return;
    try {
      const f = await (await caches.open('ml-fondo')).match('fondo');
      if (f) { url = URL.createObjectURL(await f.blob()); r.style.setProperty('--foto', `url("${url}")`) }
    } catch (e) { }
  }
  function aplicar() {
    Object.assign(r.dataset, { paleta: a.pal, fondo: a.fondo, tam: a.tam, menu: a.menu, anim: a.anim });
    const s = r.style;
    for (const p of ['--bg', '--pan', '--tx', '--ac', '--ac-tx', '--m1', '--m2', '--mtx', 'color-scheme']) s.removeProperty(p);
    if (a.pal === 'propia') {
      const t = sobre(a.bg), claro = t === '#000000', pan = `color-mix(in srgb, ${a.bg} 85%, ${claro ? '#fff' : '#000'})`;
      for (const [k, v] of Object.entries({ '--bg': a.bg, '--pan': pan, '--tx': t, '--m1': pan, '--m2': a.bg, '--mtx': t, 'color-scheme': claro ? 'light' : 'dark' })) s.setProperty(k, v);
    }
    if (a.ac) { s.setProperty('--ac', a.ac); s.setProperty('--ac-tx', sobre(a.ac)) }
    foto();
  }
  const guardar = () => { try { localStorage.setItem(K, JSON.stringify(a)) } catch (e) { } aplicar() };

  const T = {
    es: 'Apariencia|Paleta|Morado|Oscuro|Claro|Neón|Personalizada|Color de fondo|Color de acento|Usar acento de la paleta|Fondo del menú|Liso|Pistas|Flechas|Mi imagen|Elegir imagen o GIF|Tamaño de botones|Normal|Grande|Muy grande|Estilo del menú|Lista|Cuadros|Carriles|Animaciones|Según el teléfono|Activadas|Reducidas|Restaurar apariencia|Volver|No se pudo guardar la imagen',
    en: 'Appearance|Palette|Purple|Dark|Light|Neon|Custom|Background color|Accent color|Use palette accent|Menu background|Plain|Lanes|Arrows|My image|Choose image or GIF|Button size|Normal|Large|Extra large|Menu style|List|Tiles|Lane stripes|Animations|Follow phone|On|Reduced|Reset appearance|Volver|Could not save the image',
    pt: 'Aparência|Paleta|Roxo|Escuro|Claro|Neon|Personalizada|Cor de fundo|Cor de destaque|Usar destaque da paleta|Fundo do menu|Liso|Pistas|Setas|Minha imagem|Escolher imagem ou GIF|Tamanho dos botões|Normal|Grande|Muito grande|Estilo do menu|Lista|Quadros|Faixas|Animações|Seguir o celular|Ativadas|Reduzidas|Restaurar aparência|Volver|Não foi possível salvar a imagem'
  };

  /* pantalla dentro del menú principal */
  window.apariencia = function ver(m, volver) {
    let id = 'es';
    try { id = localStorage.getItem('ml-idioma') || 'es' } catch (e) { }
    const t = (T[id] || T.es).split('|');
    const crear = (padre, tag, txt) => { const n = document.createElement(tag); if (txt) n.textContent = txt; padre.append(n); return n };
    m.innerHTML = '';
    const c = crear(m, 'div');
    c.className = 'apar';
    crear(c, 'h2', t[0]);
    const redibujar = () => { const y = m.scrollTop; ver(m, volver); m.scrollTop = y };
    const lista = (k, titulo, valores, desde) => {
      const s = crear(crear(c, 'label', titulo), 'select');
      valores.forEach((v, i) => crear(s, 'option', t[desde + i]).value = v);
      s.value = a[k];
      s.onchange = () => { a[k] = s.value; guardar(); redibujar() };
    };
    const color = (k, titulo, inicial) => {
      const i = crear(crear(c, 'label', titulo), 'input');
      i.type = 'color';
      i.value = a[k] || inicial;
      i.onchange = () => { a[k] = i.value; guardar() };
    };
    lista('pal', t[1], ['morado', 'oscuro', 'claro', 'neon', 'propia'], 2);
    if (a.pal === 'propia') color('bg', t[7]);
    color('ac', t[8], getComputedStyle(r).getPropertyValue('--ac').trim());
    crear(c, 'button', t[9]).onclick = () => { a.ac = ''; guardar(); redibujar() };
    lista('fondo', t[10], ['liso', 'pistas', 'flechas', 'propio'], 11);
    if (a.fondo === 'propio') {
      const i = crear(crear(c, 'label', t[15]), 'input');
      Object.assign(i, { type: 'file', accept: 'image/*' });
      i.dataset.sinlib = 1;
      i.onchange = async () => {
        if (!i.files[0]) return;
        try {
          await (await caches.open('ml-fondo')).put('fondo', new Response(i.files[0]));
          url && URL.revokeObjectURL(url);
          url = null;
          foto();
        } catch (e) { alert(t[30]) }
      };
    }
    lista('tam', t[16], ['normal', 'grande', 'muy'], 17);
    lista('menu', t[20], ['lista', 'cuadros', 'pista'], 21);
    lista('anim', t[24], ['auto', 'si', 'no'], 25);
    crear(c, 'button', t[28]).onclick = () => { a = { ...D }; guardar(); redibujar() };
    crear(c, 'button', t[29]).onclick = volver;
  };
  aplicar();
})();
