/* ModLab: carga, menú principal, jugar mods guardados e idioma */
(() => {
  const
    L = {
      es: ['¿Qué quieres hacer?', 'Jugar un mod', 'Crear', 'Configuración', 'Salir', 'Volver', 'Idioma', 'Instalar app', 'Elige un mod', 'Elige una canción', 'Administrar mods', 'Crear iconos desde icon_app.jpg', 'Ya puedes cerrar la app.', 'Esa canción todavía no tiene notas.', 'Abre el menú de Chrome y toca "Instalar aplicación".'],
      en: ['What do you want to do?', 'Play a mod', 'Create', 'Settings', 'Exit', 'Back', 'Language', 'Install app', 'Choose a mod', 'Choose a song', 'Manage mods', 'Make icons from icon_app.jpg', 'You can close the app now.', 'That song has no notes yet.', 'Open the Chrome menu and tap "Install app".'],
      pt: ['O que você quer fazer?', 'Jogar um mod', 'Criar', 'Configurações', 'Sair', 'Voltar', 'Idioma', 'Instalar app', 'Escolha um mod', 'Escolha uma música', 'Gerenciar mods', 'Criar ícones de icon_app.jpg', 'Você já pode fechar o app.', 'Essa música ainda não tem notas.', 'Abra o menu do Chrome e toque em "Instalar app".']    
};
  let idioma = 'es', jugando = false;
  try {
    idioma = localStorage.getItem('ml-idioma') || 'es'  
} catch (e) { }
  const
    t = i => (L[idioma] || L.es)[i],
    ir = v => {
      try {
        if (v === undefined) {
          const x = sessionStorage.getItem('ml-ir');
          sessionStorage.removeItem('ml-ir');
          return x        
}
        sessionStorage.setItem('ml-ir', v)
      } catch (e) { }
    };
  const m = document.createElement('div');
  m.id = 'menu';
  m.style.display = 'none';
  document.body.append(m);
  function pantalla(titulo, botones) {
    m.innerHTML = '';
    m.style.display = 'block';
    const i = new Image();
    i.src = 'icon_app.jpg';
    i.onerror = () => i.remove();
    i.style.cssText = 'width:96px;height:96px;border-radius:20px;object-fit:cover';
    m.append(i);
    for (const [tag, txt] of [['h1', 'ModLab'], ['p', titulo]]) {
      const n = document.createElement(tag);
      n.textContent = txt;
      m.append(n);
      if (tag === 'h1') {
        const a = document.createElement('div');
        a.className = 'flechas';
        a.innerHTML = ['#c24b99">◀', '#00ffff">▼', '#12fa05">▲', '#f9393f">▶'].map(q => '<span style="margin:8px;font-size:28px;color:' + q + '</span>').join('');
        m.append(a)
      }
    }
    for (const [txt, fn] of botones) {
      const b = document.createElement('button');
      b.textContent = txt;
      b.onclick = fn;
      m.append(b)
    }
  }
  const cerrar = () => m.style.display = 'none';
  const menu = () => pantalla(t(0), [
    [t(1), mods],
    [t(2), cerrar],
    ['🌐 Modo Global', () => { cerrar(); if (typeof globalMenu === 'function') globalMenu(); else alert('Modo Global no disponible'); }],
    [t(3), ajustes],
    [t(4), salir]
  ]);
  async function mods() {
    const s = await slotInfo();
    pantalla(t(8), [
      ...s.list.map(q => [q.db === s.active ? mod.folder || q.name || 'Mod' : q.name || 'Mod', () => {
        if (q.db === s.active) return canciones();
        ir('jugar');
        save();
        goSlot(q.db, s)      
}]),
      [t(10), () => {
        cerrar();
        slotsMenu()      
}],
      [t(5), menu]])
  }
  function canciones() {
    pantalla(t(9), [...mod.songs.map(q => [q.name, () => jugar(q.id)]), [t(5), mods]])  
}
  async function jugar(id) {
    await openSong(id);
    if (!DIFS.some(k => notes[k].length)) return say(t(13));
    cerrar();
    jugando = true;
    await openStage()
  }
  const salirBase = leave;
  leave = function(...a) {
    const r = salirBase(...a);
    if (jugando) {
      jugando = false;
      closeModal();
      menu()    
}
    return r  
};
  function ajustes() {
    const
      lang = (k, n) => [(idioma === k ? '✅ ' : '') + n, () => {
        idioma = k;
        try {
          localStorage.setItem('ml-idioma', k)        
} catch (e) { }
        dispatchEvent(new Event('ml-idioma'));
        ajustes()
}];
    pantalla(t(6), [
      lang('es', 'Español latino'),
      lang('en', 'English'),
      lang('pt', 'Português'),
      [t(7), () => window.instalarApp ? window.instalarApp() : alert(t(14))],
      [t(5), menu]])
    const ap = document.createElement('button');
    ap.textContent = '🎨 ' + ({ en: 'Appearance', pt: 'Aparência' }[idioma] || 'Apariencia');
    ap.onclick = () => apariencia(m, ajustes);
    m.lastChild.before(ap);
  }
  async function iconos() {
    try {
      const
        img = await createImageBitmap(await (await fetch('icon_app.jpg', { cache: 'reload' })).blob()),
        l = Math.min(img.width, img.height);
      for (const n of [192, 512]) {
        const c = document.createElement('canvas');
        c.width = c.height = n;
        c.getContext('2d').drawImage(img, (img.width - l) / 2, (img.height - l) / 2, l, l, 0, 0, n, n);
        const a = document.createElement('a');
        a.href = c.toDataURL('image/png');
        a.download = `icon-${n}.png`;
        a.click()
      }
    } catch (e) {
      alert('No encontré icon_app.jpg')    
}
  }
  function salir() {
    save();
    saveScene();
    window.close();
    pantalla(t(12), [[t(5), menu]])  
}
  const volver = document.createElement('button');
  volver.textContent = '🏠 Menú';
  volver.style.minHeight = '48px';
  volver.onclick = () => {
    stop();
    save();
    if (typeof saveScene === 'function') saveScene();
    closeModal();
    jugando = false;
    menu();
  };
  $('mod').parentElement.append(volver);
  /* lista de mods con indicador del activo */
  const modsBase = mods;
  mods = async function () {
    const s = await slotInfo(), nombres = { normal: 'Normal', cuadricula: 'Cuadrícula', lista: 'Solo nombres' };
    let vista = 'normal';
    try { vista = localStorage.getItem('ml-vista') || vista } catch (e) { }
    pantalla(t(8), [[t(10), () => { cerrar(); slotsMenu(); }], [t(5), menu]]);
    const ancla = m.querySelector('button'), cambia = document.createElement('button'), caja = document.createElement('div');
    cambia.textContent = '👁 Vista: ' + nombres[vista];
    cambia.onclick = () => {
      const k = Object.keys(nombres);
      try { localStorage.setItem('ml-vista', k[(k.indexOf(vista) + 1) % k.length]) } catch (e) { }
      mods();
    };
    const rejilla = vista === 'cuadricula';
    caja.style.cssText = 'max-width:' + (rejilla ? 520 : 340) + 'px;margin:10px auto;display:grid;gap:10px;grid-template-columns:' + (rejilla ? 'repeat(2,minmax(0,1fr))' : 'minmax(0,1fr)');
    for (const q of s.list) {
      const activo = q.db === s.active, b = document.createElement('button');
      b.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:6px;font-size:17px;flex-direction:' + (rejilla ? 'column' : 'row');
      if (vista !== 'lista' && (q.mini || rejilla)) {
        const im = document.createElement(q.mini ? 'img' : 'span');
        if (q.mini) im.src = q.mini;
        else im.textContent = '🎵';
        im.style.cssText = 'aspect-ratio:16/9;object-fit:cover;border-radius:6px;display:grid;place-content:center;width:' + (rejilla ? '100%' : '80px');
        b.append(im);
      }
      b.append((activo ? '▶ ' : '') + ((activo && mod.folder) || q.name || 'Mod'));
      b.onclick = () => {
        if (activo) return canciones();
        ir('jugar');
        save();
        goSlot(q.db, s);
      };
      caja.append(b);
    }
    ancla.before(cambia, caja);
  };
  const cambiar = goSlot;
  goSlot = (d, s) => {
    try {
      if (!sessionStorage.getItem('ml-ir')) ir('crear');
    } catch (e) { }
    return cambiar(d, s);
  };
  const
    desde = performance.now(),
    espera = setInterval(() => {
      if (!('listo' in window) || performance.now() - desde < 300) return;
      clearInterval(espera);
      const v = ir();
      v === 'crear' ? cerrar() : v === 'jugar' ? canciones() : menu();
      document.getElementById('carga')?.remove();
      dispatchEvent(new Event('ml-listo'));
    }, 100);
})();
