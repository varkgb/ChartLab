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
      btn(box, '🌐 Modo Global (comunidad)', globalMenu, 'fnf-btn main');
      btn(box, '☁ Subir a Modo Global', () => subirAGlobal(), 'fnf-btn');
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
    if (!uso) btn(box, '☁ Subir a Modo Global', () => subirAGlobal(q.id), 'fnf-btn');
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

/* ========== Modo Global Gratis (solo Firestore, SDK modular v9) ========== */
/* La configuración está en js/ui/firebase-config.js. El ZIP se guarda en trozos dentro de Firestore
   (mods/{id}/partes/{n}) porque Firebase Storage pide plan de pago con tarjeta. */
const TROZO = 900000; /* cada documento de Firestore admite menos de 1 MB */
const MAX_MOD = 100 * 1024 * 1024; /* si lo cambias, cambia también firestore.rules */
const ESPERA = 120000; /* máximo por trozo antes de darlo por fallido */

let fbApp = null, fbDb = null;

async function initFirebase() {
  if (fbApp) return true;
  if (typeof firebaseConfig === 'undefined' || !firebaseConfig.apiKey || firebaseConfig.apiKey === 'TU_API_KEY') {
    alert('Configura firebaseConfig en js/ui/firebase-config.js con los datos de tu proyecto Firebase.');
    return false;
  }
  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js');
    const { getFirestore, collection, doc, setDoc, getDoc, getDocs, query, orderBy, limit, Bytes } = await import('https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js');
    fbApp = initializeApp(firebaseConfig);
    fbDb = getFirestore(fbApp);
    window._fb = { collection, doc, setDoc, getDoc, getDocs, query, orderBy, limit, Bytes };
    return true;
  } catch (e) {
    console.error(e);
    alert('No se pudo cargar Firebase: ' + e.message);
    return false;
  }
}

/* La subida usa la API REST: el SDK, si no logra conectar, se queda esperando sin avisar nunca */
const aBase64 = u8 => {
  let s = '';
  for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(s);
};

function motivoFirebase(estado, detalle) {
  const por = estado === 404 ? 'No encontré la base de datos. Crea Firestore en la consola de Firebase.'
    : estado === 403 ? 'Firebase rechazó la subida. Publica las reglas nuevas de firestore.rules en la consola.'
    : estado === 429 ? 'Se acabó la cuota gratis de Firebase (espacio o subidas de hoy).'
    : 'Firebase respondió con error ' + estado + '.';
  return por + (detalle ? ' (' + detalle + ')' : '');
}

async function crearDoc(coleccion, id, fields, cancelar) {
  const url = 'https://firestore.googleapis.com/v1/projects/' + firebaseConfig.projectId +
    '/databases/(default)/documents/' + coleccion + '?documentId=' + id + '&key=' + firebaseConfig.apiKey;
  const body = JSON.stringify({ fields });
  for (let intento = 1; ; intento++) {
    if (cancelar.aborted) throw Error('Subida cancelada.');
    const corte = new AbortController(), parar = () => corte.abort();
    const reloj = setTimeout(parar, ESPERA);
    cancelar.addEventListener('abort', parar);
    let r = null, detalle = '';
    try {
      r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: corte.signal });
      if (!r.ok) detalle = (await r.json().catch(() => null))?.error?.message || '';
    } catch (e) {
      r = null;
    } finally {
      clearTimeout(reloj);
      cancelar.removeEventListener('abort', parar);
    }
    if (cancelar.aborted) throw Error('Subida cancelada.');
    /* 409 al reintentar: el intento anterior sí llegó */
    if (r && (r.ok || (r.status === 409 && intento > 1))) return;
    if (r && r.status < 500) throw Error(motivoFirebase(r.status, detalle));
    if (intento >= 3) throw Error(r ? motivoFirebase(r.status, detalle)
      : 'No hubo respuesta de Firebase. Revisa tu internet y, si tienes VPN, apágala.');
    await new Promise(ok => setTimeout(ok, 2000 * intento));
  }
}

/* miniatura 320×180 en JPG, guardada dentro de la ficha; '' = sin miniatura, null = cancelar */
function pedirMini() {
  return new Promise(ok => {
    const p = el(document.body, 'div');
    p.style.cssText = 'position:fixed;inset:0;z-index:100;background:#000e;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;color:#fff;font:18px system-ui';
    const fin = v => { p.remove(); ok(v); };
    el(p, 'div', 'Elige la miniatura (JPG, PNG o ASTC)');
    const i = el(p, 'input');
    i.type = 'file';
    i.accept = '.jpg,.jpeg,.png,.astc';
    i.dataset.sinlib = 1;
    i.onchange = async () => {
      try {
        let f = i.files[0];
        if (/\.astc$/i.test(f.name)) f = await astcToPng(f);
        const img = await createImageBitmap(f), c = document.createElement('canvas');
        c.width = 320;
        c.height = 180;
        const e = Math.max(320 / img.width, 180 / img.height);
        c.getContext('2d').drawImage(img, (320 - img.width * e) / 2, (180 - img.height * e) / 2, img.width * e, img.height * e);
        fin(c.toDataURL('image/jpeg', .8));
      } catch (e) { alert('No pude abrir esa imagen.'); }
    };
    btn(p, 'Subir sin miniatura', () => fin(''));
    btn(p, 'Cancelar', () => fin(null));
  });
}

/** Empaqueta el mod actual (o uno de la biblioteca) en un .zip ligero y lo sube */
async function subirAGlobal(libId) {
  if (typeof firebaseConfig === 'undefined' || !firebaseConfig.apiKey || firebaseConfig.apiKey === 'TU_API_KEY') {
    return alert('Configura firebaseConfig en js/ui/firebase-config.js con los datos de tu proyecto Firebase.');
  }
  let nombre = (typeof mod !== 'undefined' && mod.folder) ? mod.folder : 'ModLab-mod';
  let autor = prompt('Tu nombre o nick (autor):', localStorage.getItem('ml-autor') || '') || 'Anónimo';
  try { localStorage.setItem('ml-autor', autor) } catch (e) {}
  let titulo = prompt('Título del mod en Modo Global:', nombre);
  if (!titulo) return;
  const mini = await pedirMini();
  if (mini === null) return;

  const msg = el(document.body, 'div', null);
  msg.style.cssText = 'position:fixed;inset:0;z-index:100;background:#000e;display:grid;place-content:center;gap:16px;padding:24px;text-align:center;color:#fff;font:20px system-ui';
  const texto = el(msg, 'div', 'Preparando y subiendo…');
  const control = new AbortController();
  const salir = btn(msg, 'Cancelar', () => {
    if (control.signal.aborted || salir.textContent === 'Cerrar') return msg.remove();
    control.abort();
  });
  try {
    let blob;
    if (libId) {
      const d = await libGet('lib-' + libId);
      if (!d || !d.files) throw Error('Mod no encontrado en biblioteca');
      const files = [];
      for (const [n, b] of Object.entries(d.files)) {
        const data = b instanceof Blob ? new Uint8Array(await b.arrayBuffer()) : (b instanceof Uint8Array ? b : new Uint8Array(b));
        files.push([n, data]);
      }
      blob = zip(files);
      nombre = d.name || nombre;
    } else {
      // Empaqueta el mod actual: intercepta give() temporalmente para obtener el blob
      if (typeof exportarZip !== 'function') throw Error('No hay mod activo para empaquetar.');
      let capturado = null;
      const giveOrig = window.give;
      window.give = async (data, name, note) => {
        capturado = data instanceof Blob ? data : new Blob([data]);
        return capturado;
      };
      try {
        await exportarZip();
      } finally {
        window.give = giveOrig;
        if (capturado) closeModal(); /* quita el aviso «Mod guardado» */
      }
      if (!capturado) throw Error('No se pudo generar el ZIP del mod actual. Guarda o crea contenido primero.');
      blob = capturado;
    }
    if (blob.size > MAX_MOD) throw Error('El mod pesa ' + (blob.size / 1048576).toFixed(1) + ' MB y el máximo es ' + MAX_MOD / 1048576 + ' MB.');
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const datos = new Uint8Array(await blob.arrayBuffer());
    const partes = Math.ceil(datos.length / TROZO);
    for (let n = 0; n < partes; n++) {
      texto.textContent = 'Subiendo ' + (n + 1) + ' de ' + partes + '… (' + Math.round(n / partes * 100) + '%)';
      await crearDoc('mods/' + id + '/partes', n, { d: { bytesValue: aBase64(datos.subarray(n * TROZO, (n + 1) * TROZO)) } }, control.signal);
    }
    /* la ficha va al final: así la lista nunca muestra mods a medias */
    await crearDoc('mods', id, {
      title: { stringValue: titulo.slice(0, 80) },
      author: { stringValue: autor.slice(0, 40) },
      created: { integerValue: String(Date.now()) },
      size: { integerValue: String(blob.size) },
      partes: { integerValue: String(partes) },
      ...(mini && { mini: { stringValue: mini } })
    }, control.signal);
    texto.textContent = '✅ Subido a Modo Global';
    salir.remove();
    setTimeout(() => msg.remove(), 1800);
  } catch (e) {
    console.error(e);
    texto.textContent = 'Error al subir: ' + e.message;
    salir.textContent = 'Cerrar'; /* se queda en pantalla para poder leerlo */
  }
}

/** Lista los mods de la comunidad y permite Descargar y Jugar */
async function globalMenu() {
  if (!(await initFirebase())) return;
  const { collection, doc, getDoc, getDocs, query, orderBy, limit } = window._fb;
  ventana('🌐 Modo Global', async (box, cerrar) => {
    el(box, 'div', 'Mods subidos por la comunidad. Toca “Descargar y Jugar” para instalarlos en tu biblioteca local.');
    const listaEl = el(box, 'div');
    listaEl.textContent = 'Cargando…';
    try {
      const q = query(collection(fbDb, 'mods'), orderBy('created', 'desc'), limit(50));
      const snap = await getDocs(q);
      listaEl.textContent = '';
      if (snap.empty) {
        el(listaEl, 'div', 'Todavía no hay mods públicos. Sé el primero en subir uno.');
        return;
      }
      snap.forEach(ficha => {
        const d = ficha.data();
        const fila = el(listaEl, 'div');
        fila.style.cssText = 'display:flex;flex-direction:column;gap:6px;padding:10px;border:1px solid var(--ac);border-radius:10px;margin:8px 0';
        if (/^data:image\/jpeg;base64,/.test(d.mini)) {
          const im = el(fila, 'img');
          im.src = d.mini;
          im.style.cssText = 'width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px';
        }
        el(fila, 'b', d.title || 'Sin título');
        el(fila, 'small', 'por ' + (d.author || 'Anónimo') + (d.size ? ' · ' + Math.round(d.size / 1024) + ' KB' : ''));
        const b = btn(fila, '⬇ Descargar y Jugar', async () => {
          b.disabled = true;
          b.textContent = 'Descargando…';
          try {
            const trozos = [];
            for (let n = 0; n < d.partes; n++) {
              b.textContent = 'Descargando ' + (n + 1) + ' de ' + d.partes + '…';
              const parte = await getDoc(doc(fbDb, 'mods', ficha.id, 'partes', String(n)));
              if (!parte.exists()) throw Error('Al mod le faltan partes.');
              trozos.push(parte.data().d.toUint8Array());
            }
            const blob = new Blob(trozos);
            const z = await leerZip(blob);
            const files = {};
            for (const r in z) if (!r.endsWith('/')) files[r] = new Blob([await z[r]()]);
            const id = 'g' + Date.now();
            const nombre = d.title || 'Mod Global';
            await libPut('lib-' + id, { name: nombre, files, global: true, author: d.author });
            await libPut('lib-lista', [...await libLista(), { id, name: nombre }]);
            b.textContent = 'Preparando para jugar…';
            const listo = await importarParaJugar(new File([blob], 'mod.zip'), { titulo: nombre, mini: d.mini });
            b.textContent = listo ? '✅ Ya está en «Jugar un mod»' : '✅ Guardado en tu biblioteca';
            setTimeout(() => { cerrar(); libMenu(); }, 900);
          } catch (e) {
            alert('No se pudo descargar: ' + e.message);
            b.disabled = false;
            b.textContent = '⬇ Descargar y Jugar';
          }
        }, 'fnf-btn main');
      });
    } catch (e) {
      listaEl.textContent = 'Error al listar: ' + e.message + '. Revisa las reglas de Firestore (lectura pública recomendada para la colección mods).';
    }
    btn(box, '← Volver', () => libMenu(), 'atras');
  });
}

