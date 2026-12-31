/* ---------- Mods importados: biblioteca de archivos, aparte del mod actual ---------- */
const
  CATS = [
    ['personajes', '🧍 Personajes', /(images|data)\/characters\//i],
    ['scripts', '📜 Scripts', /(^|\/)scripts\/|\.(hxc|hx|lua)$/i],
    ['videos', '🎬 Videos', /\.(mp4|webm)$/i],
    ['sonidos', '🔊 Sonidos', /(^|\/)sounds\//i],
    ['musica', '🎵 Música', /(^|\/)(songs|music)\/.*\.(ogg|mp3|wav)$/i],
    ['objetos', '🖼 Objetos e imágenes', /(^|\/)images\/|\.(png|jpe?g|gif|astc)$/i],
    ['datos', '📊 Datos y charts', /(^|\/)data\/|\.(json|xml|txt)$/i],
    ['otros', '📁 Otros', /./]];
const catDe = ruta => CATS.find(q => q[2].test(ruta))[0];
const libGet = k => index('readonly', o => o.get(k)), libPut = (k, v) => index('readwrite', o => o.put(v, k));
/* pasa a la biblioteca común lo que estaba guardado dentro de este mod */
const
  libLista = async () => {
    const l = await libGet('lib-lista') || [], viejos = await dbGet('lib-lista') || [];
    if (!viejos.length) return l;
    for (const q of viejos) if (!l.some(o => o.id === q.id)) {
      await libPut('lib-' + q.id, await dbGet('lib-' + q.id));
      l.push(q)    
}
    await libPut('lib-lista', l);
    await dbPut('lib-lista', []);
    for (const q of viejos) await dbPut('lib-' + q.id, null);
    return l
  };
/* ventana propia, encima de la que ya está abierta, para no perder lo que se estaba haciendo */
function ventana(titulo, armar) {
  document.getElementById('lib')?.remove();
  const m = el(document.body, 'div', null, 'modal');
  m.id = 'lib';
  m.style.zIndex = 40;
  const box = el(m, 'div', null, 'box full');
  const cerrar = () => m.remove();
  btn(box, '✖ Cerrar', cerrar, 'atras');
  el(box, 'h3', titulo);
  armar(box, cerrar)
}
async function libMenu(uso) {
  const lista = await libLista();
  ventana('📚 Biblioteca', box => {
    if (!uso) {
      btn(box, '⭐ Mis presets de personajes', presetsMenu, 'main');
      el(box, 'b', 'Mods importados');
      const i = el(box, 'input');
      i.type = 'file';
      i.accept = '.zip';
      i.dataset.sinlib = 1;
      el(box, 'div', 'Elige un mod (.zip) para guardarlo aquí.');
      i.onchange = async () => {
        const f = i.files[0];
        if (!f) return;
        try {
          const nombre = prompt('Nombre para este mod:', f.name.replace(/\.zip$/i, ''));
          if (!nombre) return;
          const z = await leerZip(f), files = {};
          for (const r in z) if (!r.endsWith('/')) files[r] = new Blob([await z[r]()]);
          const id = 'l' + Date.now();
          await libPut('lib-' + id, { name: nombre, files });
          await libPut('lib-lista', [...await libLista(), { id, name: nombre }]);
          libMenu()
        } catch (e) {
          alert(e.message)        
}
      }
    }
    if (!lista.length) el(box, 'div', 'Todavía no hay mods guardados.');
    for (const q of lista) btn(box, '📁 ' + q.name, () => libMod(q, uso))
  })
}
async function libMod(q, uso) {
  const d = await libGet('lib-' + q.id), rutas = Object.keys(d.files).filter(r => !uso || uso.sirve(r));
  ventana('📁 ' + q.name, box => {
    btn(box, '← Mis mods', () => libMenu(uso));
    if (!rutas.length) el(box, 'div', 'Este mod no tiene archivos de ese tipo.');
    for (const [c, t] of CATS) {
      const n = rutas.filter(r => catDe(r) === c).length;
      if (n) btn(box, `${t} (${n})`, () => libCat(q, d, c, uso))    
}
    if (!uso) btn(box, '🗑 Borrar este mod guardado', async () => {
      if (!confirm('¿Borrar ' + q.name + '?')) return;
      await libPut('lib-' + q.id, null);
      await libPut('lib-lista', (await libLista()).filter(o => o.id !== q.id));
      libMenu()
    })
  });
  if (uso?.cat && rutas.some(r => catDe(r) === uso.cat)) {
    const c = uso.cat;
    libCat(q, d, c, uso)  
}
}
function libCat(q, d, c, uso) {
  const marcados = new Set();
  ventana(CATS.find(o => o[0] === c)[1], (box, cerrar) => {
    btn(box, '← ' + q.name, () => libMod(q, uso && { ...uso, cat: null }));
    const
      usar = rs => {
        const dt = new DataTransfer();
        for (const r of rs) {
          const
            n = r.split('/').pop(),
            ext = n.split('.').pop().toLowerCase(),
            tipo = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', ogg: 'audio/ogg', mp4: 'video/mp4' }[ext] || '';
          dt.items.add(new File([d.files[r]], n, { type: tipo }))
        }
        uso.input.files = dt.files;
        cerrar();
        uso.input.dispatchEvent(new Event('change', { bubbles: true }))
      };
    const busca = el(box, 'input');
    busca.placeholder = 'Buscar archivo…';
    busca.oninput = () => {
      for (const f of box.querySelectorAll('[data-ruta]')) f.style.display = f.dataset.ruta.includes(busca.value.toLowerCase()) ? 'flex' : 'none'
    };
    if (uso?.input.multiple) btn(box, '✔ Usar los marcados', () => marcados.size && usar([...marcados]), 'main');
    for (const r of Object.keys(d.files).filter(r => catDe(r) === c && (!uso || uso.sirve(r))).sort()) {
      const fila = el(box, 'div');
      fila.dataset.ruta = r.toLowerCase();
      fila.style.cssText = 'display:flex;gap:8px;align-items:center';
      if (/\.(png|jpe?g|gif)$/i.test(r)) miniatura(fila, d.files[r]);
      const corto = r.split('/').slice(-2).join('/');
      if (!uso) {
        el(fila, 'span', corto);
        continue      
}
      const
        b = btn(fila, corto, () => {
          if (!uso.input.multiple) return usar([r]);
          marcados.has(r) ? marcados.delete(r) : marcados.add(r);
          b.textContent = (marcados.has(r) ? '✅ ' : '') + corto
        });
      b.style.flex = '1'
    }
  })
}
async function presetsMenu() {
  const l = await leerPresets();
  ventana('⭐ Mis presets', box => {
    btn(box, '← Biblioteca', () => libMenu());
    const busca = el(box, 'input'), quien = sel_(box, 'Usar como', [['dad', 'Enemigo'], ['bf', 'Jugador'], ['gf', 'GF'], ['extra', 'Personaje extra']], 'dad'), msg = el(box, 'div', ''), filas = el(box, 'div');
    busca.placeholder = 'Buscar por nombre o grupo…';
    const pintar = () => {
      filas.textContent = '';
      const hay = l.filter(p => (p.grupo + ' ' + p.nombre).toLowerCase().includes(busca.value.toLowerCase()));
      if (!hay.length) el(filas, 'div', l.length ? 'Nada con ese nombre.' : 'Guarda uno desde Importar personaje.');
      for (const p of hay) {
        if (p.datos.png) vista(filas, p.datos.png, p.grupo + ' / ' + p.nombre);
        else el(filas, 'div', p.grupo + ' / ' + p.nombre);
        btn(filas, '✔ Usar en este mod', async () => {
          try {
            await usarPreset(p, quien.value);
            msg.textContent = '✅ ' + p.nombre + ' agregado.'
          } catch (x) {
            msg.textContent = 'No pude usarlo: ' + x.message
          }
        });
        btn(filas, '🗑 Borrar', async () => {
          if (!confirm('¿Borrar ' + p.nombre + '?')) return;
          l.splice(l.indexOf(p), 1);
          await ponerPresets(l);
          pintar()
        })
      }
    };
    busca.oninput = pintar;
    pintar()
  })
}
async function usarPreset(p, quien) {
  const { uid: _, kind: __, ...d } = p.datos;
  let e = quien !== 'extra' && scene.list.find(q => q.kind === quien);
  if (e) {
    for (const k in e) if (k !== 'uid' && k !== 'kind') delete e[k];
    Object.assign(e, d);
    delete icons[e.kind]
  } else scene.list.push(e = { ...d, uid: 'extra' + Date.now(), kind: 'extra' });
  while (scene.list.some(q => q !== e && q.id === e.id)) e.id += '-2';
  media.delete(e.uid);
  await prepare(e);
  scene.custom = true;
  await saveScene()
}
/* en cada "Elegir archivos" agrega el botón, y entra directo a la carpeta que toca */
function conectar(i) {
  if (i.dataset.sinlib) return;
  i.dataset.sinlib = 1;
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = '📚 Desde mis mods importados';
  b.onclick = ev => {
    ev.preventDefault();
    ev.stopPropagation();
    const
      acc = (i.accept || '').toLowerCase(),
      exts = acc.match(/\.\w+/g) || (acc.includes('audio') ? ['.ogg', '.mp3'] : acc.includes('video') ? ['.mp4'] : acc.includes('image') ? ['.png', '.jpg', '.gif'] : null);
    const
      texto = ((i.closest('.box')?.querySelector('h3')?.textContent || '') + ' ' + (i.previousElementSibling?.textContent || '') + ' ' + (i.parentElement?.firstChild?.textContent || '')).toLowerCase();
    const
      cat = /personaje|boyfriend|enemigo|game over|muerte/.test(texto) && !/sonido/.test(texto) ? 'personajes' : /sonido|scroll|confirmar/.test(texto) ? 'sonidos' : /instrumental|voces|música/.test(texto) ? 'musica' : /video|cinem/.test(texto) ? 'videos' : 'objetos';
    libMenu({ input: i, cat, sirve: r => !exts || exts.some(x => r.toLowerCase().endsWith(x)) })
  };
  (i.closest('label') || i).after(b)
}
new MutationObserver(() => document.querySelectorAll('input[type=file]').forEach(conectar)).observe(document.body, { childList: true, subtree: true });
document.querySelectorAll('input[type=file]').forEach(i => {
  if (i.offsetParent) conectar(i)
});
{
  const b = document.createElement('button');
  b.textContent = '📚 Biblioteca';
  b.onclick = () => libMenu();
  document.getElementById('mod').after(b)
}

