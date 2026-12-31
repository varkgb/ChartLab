/* Parte 6: deshacer/rehacer y copias de seguridad */
window.Hist = (() => {
  const pila = (ver, copia, poner, guardar) => {
    let base, s0, k, atras = [], luego = [];
    const fija = () => { k = mod.cur; base = ver(); s0 = copia() };
    const p = {
      reinicia() { atras = []; luego = []; fija() },
      anota() {
        if (base === undefined || k !== mod.cur) return p.reinicia();
        if (ver() === base) return;
        atras.push(s0); if (atras.length > 60) atras.shift();
        luego = []; fija();
      },
      mover(re) {
        p.anota();
        const de = re ? luego : atras, a = re ? atras : luego;
        if (!de.length) return say(re ? 'Nada que rehacer.' : 'Nada que deshacer.');
        a.push(s0);
        /* sin await en el editor: el bot deshace y vuelve a escribir en el mismo instante */
        const r = poner(de.pop()), fin = () => { fija(); guardar() };
        return r ? r.then(fin) : fin();
      }
    };
    return p;
  };
  const texto = () => JSON.stringify([notes, events]);
  const chart = pila(texto, texto, x => { [notes, events] = JSON.parse(x); last = null },
    () => { showLen(); dirty = true; save() });
  const escena = pila(() => JSON.stringify(scene), () => structuredClone(scene),
    async x => { scene = structuredClone(x); sel = null; for (const e of scene.list) await prepare(e) },
    () => { saveScene(); dirty = true; bar() });

  const enc = async (v, f) => {
    if (v instanceof Blob) { f.push(new Uint8Array(await v.arrayBuffer())); return { $b: f.length - 1, t: v.type, n: v.name } }
    if (v instanceof ArrayBuffer || ArrayBuffer.isView(v)) {
      f.push(new Uint8Array(v instanceof ArrayBuffer ? v : v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)));
      return { $a: f.length - 1, c: v.constructor.name };
    }
    if (!v || typeof v !== 'object') return v;
    const o = Array.isArray(v) ? [] : {};
    for (const k in v) o[k] = await enc(v[k], f);
    return o;
  };
  const dec = async (v, f) => {
    if (!v || typeof v !== 'object') return v;
    if ('$b' in v) { const d = await f(v.$b); return v.n === undefined ? new Blob([d], { type: v.t }) : new File([d], v.n, { type: v.t }) }
    if ('$a' in v) { const b = (await f(v.$a)).slice().buffer; return v.c === 'ArrayBuffer' ? b : new window[v.c](b) }
    const o = Array.isArray(v) ? [] : {};
    for (const k in v) o[k] = await dec(v[k], f);
    return o;
  };
  const leer = n => new Promise((ok, no) => {
    const r = indexedDB.open(n, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p');
    r.onerror = () => no(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction('p'), o = t.objectStore('p'), k = o.getAllKeys(), v = o.getAll();
      t.oncomplete = () => { r.result.close(); ok(k.result.map((x, i) => [x, v.result[i]])) };
      t.onerror = () => no(t.error);
    };
  });
  const AJUSTES = ['ml-apariencia', 'ml-idioma', 'ajusteAudio', 'onda'];

  async function respaldar() {
    try {
      say('Creando la copia…');
      const s = await slotInfo(), f = [], mods = [], extra = [];
      for (const m of s.list) mods.push({ name: m.name, datos: await enc(await leer(m.db), f) });
      for (const [k, v] of await leer('charter-index')) if (k !== 'slots') extra.push([k, await enc(v, f)]);
      const fondo = await (await caches.open('ml-fondo')).match('fondo');
      const json = { modlab: 1, mods, extra, fondo: fondo && await enc(await fondo.blob(), f),
        ajustes: AJUSTES.map(k => [k, localStorage.getItem(k)]).filter(a => a[1] !== null) };
      give(zip([['copia.json', new TextEncoder().encode(JSON.stringify(json))], ...f.map((d, i) => ['f/' + i, d])]),
        'modlab-copia-' + new Date().toISOString().slice(0, 10) + '.zip', `Copia de ${mods.length} mod(s) lista.`);
    } catch (e) { say('No pude crear la copia: ' + e.message) }
  }

  async function restaurar(file) {
    try {
      const z = await leerZip(file);
      if (!z['copia.json']) throw Error('ese .zip no es una copia de ModLab');
      const j = JSON.parse(new TextDecoder().decode(await z['copia.json']())), f = i => z['f/' + i]();
      if (!confirm(`Se añadirán ${j.mods.length} mod(s) como copias. No se borra ninguno. ¿Seguir?`)) return;
      const s = await slotInfo();
      let n = 0;
      for (const m of j.mods) {
        const db = 'charter-fnf-' + Date.now() + '-' + n++;
        await writeDB(db, (await dec(m.datos, f)));
        s.list.push({ db, name: (m.name || 'Mod') + ' (restaurado)' });
        await setSlots(s);
      }
      /* presets y biblioteca: se suman sin pisar lo actual */
      for (const [k, raw] of j.extra) {
        const v = await dec(raw, f), hay = await libGet(k);
        if (hay === undefined) await libPut(k, v);
        else if (Array.isArray(hay) && Array.isArray(v)) {
          const id = x => x?.id ?? JSON.stringify(x), ya = new Set(hay.map(id));
          await libPut(k, [...hay, ...v.filter(x => !ya.has(id(x)))]);
        }
      }
      for (const [k, v] of j.ajustes) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
      const c = await caches.open('ml-fondo');
      if (j.fondo && !await c.match('fondo')) await c.put('fondo', new Response(await dec(j.fondo, f)));
      say(`Restaurados ${n} mod(s). Ábrelos desde la lista de mods.`);
      slotsMenu();
    } catch (e) { say('No pude restaurar: ' + e.message) }
  }
  const elegir = () => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = '.zip';
    i.onchange = () => i.files[0] && restaurar(i.files[0]);
    i.click();
  };
  return { chart, escena, respaldar, elegir };
})();

$('undo').onclick = () => Hist.chart.mover(false);
const rehacer = $('undo').cloneNode();
rehacer.id = 'redo';
rehacer.textContent = '↪ Rehacer';
rehacer.onclick = () => Hist.chart.mover(true);
$('undo').after(rehacer);
if ($('dock')) $('dock').style.gridTemplateColumns = 'repeat(5, minmax(0, 1fr))';
Hist.chart.reinicia();
