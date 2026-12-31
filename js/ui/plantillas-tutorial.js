/* T25 Plantillas · T26 Tutorial */
/* Plantillas de eventos y de escena reutilizables entre mods (localStorage) */

const PLANTILLAS_KEY = 'ml-plantillas';

function leerPlantillas() {
  try {
    return JSON.parse(localStorage.getItem(PLANTILLAS_KEY) || '{"eventos":[],"escenas":[]}');
  } catch (e) {
    return { eventos: [], escenas: [] };
  }
}

function guardarPlantillas(p) {
  try {
    localStorage.setItem(PLANTILLAS_KEY, JSON.stringify(p));
  } catch (e) {
    say('No pude guardar la plantilla (espacio lleno).');
  }
}

function plantillasMenu() {
  full('Plantillas', box => {
    el(box, 'div', 'Guarda grupos de eventos o la posición de la escena para reutilizarlos en otros mods.');
    const p = leerPlantillas();
    el(box, 'h3', 'Eventos');
    const gE = el(box, 'div', null, 'grid');
    btn(gE, '💾 Guardar eventos de esta canción', () => {
      if (!events.length) return say('No hay eventos en esta canción.');
      const nombre = prompt('Nombre de la plantilla de eventos', 'Mis eventos');
      if (!nombre) return;
      const copia = evAqui().map(q => ({ t: q.t, e: q.e, v: { ...q.v } }));
      const base = copia[0]?.t || 0;
      const rel = copia.map(q => ({ ...q, t: q.t - base }));
      p.eventos.push({ id: 'e' + Date.now(), name: nombre.trim(), items: rel });
      guardarPlantillas(p);
      plantillasMenu();
    });
    if (!p.eventos.length) el(box, 'div', 'Aún no hay plantillas de eventos.');
    for (const q of p.eventos) {
      const fila = el(box, 'div', null, 'grid');
      btn(fila, '📋 ' + q.name + ' (' + q.items.length + ')', () => aplicarPlantillaEventos(q));
      btn(fila, '🗑', () => {
        if (!confirm('¿Borrar plantilla “' + q.name + '”?')) return;
        p.eventos = p.eventos.filter(x => x.id !== q.id);
        guardarPlantillas(p);
        plantillasMenu();
      });
    }
    el(box, 'h3', 'Escena (posiciones)');
    const gS = el(box, 'div', null, 'grid');
    btn(gS, '💾 Guardar posiciones de esta escena', () => {
      const nombre = prompt('Nombre de la plantilla de escena', 'Mi escena');
      if (!nombre) return;
      const items = (scene.list || []).map(e => ({
        kind: e.kind,
        id: e.id,
        x: e.x,
        y: e.y,
        s: e.s,
        z: e.z,
        flip: e.flip
      }));
      p.escenas.push({ id: 's' + Date.now(), name: nombre.trim(), items, stageId: scene.stageId || '' });
      guardarPlantillas(p);
      plantillasMenu();
    });
    if (!p.escenas.length) el(box, 'div', 'Aún no hay plantillas de escena.');
    for (const q of p.escenas) {
      const fila = el(box, 'div', null, 'grid');
      btn(fila, '🎬 ' + q.name + ' (' + q.items.length + ')', () => aplicarPlantillaEscena(q));
      btn(fila, '🗑', () => {
        if (!confirm('¿Borrar plantilla “' + q.name + '”?')) return;
        p.escenas = p.escenas.filter(x => x.id !== q.id);
        guardarPlantillas(p);
        plantillasMenu();
      });
    }
    btn(box, '✔ Listo', closeModal, 'main');
  });
}

function aplicarPlantillaEventos(q) {
  const desde = typeof cur === 'number' ? cur : 0;
  for (const item of q.items) {
    events.push({ t: Math.max(0, desde + item.t), e: item.e, v: { ...item.v } });
  }
  events.sort((a, b) => a.t - b.t);
  save();
  say('Añadidos ' + q.items.length + ' eventos desde “' + q.name + '”.');
  closeModal();
  if (typeof eventList === 'function') eventList();
}

function aplicarPlantillaEscena(q) {
  for (const item of q.items) {
    const e = (scene.list || []).find(x => x.kind === item.kind && (item.kind !== 'extra' || x.id === item.id));
    if (!e) continue;
    e.x = item.x;
    e.y = item.y;
    if (item.s != null) e.s = item.s;
    if (item.z != null) e.z = item.z;
    if (item.flip != null) e.flip = item.flip;
  }
  if (typeof saveScene === 'function') saveScene();
  dirty = true;
  say('Posiciones aplicadas desde “' + q.name + '”.');
  closeModal();
}

/* ---------- T26 Tutorial corto ---------- */
const TUTORIAL_KEY = 'ml-tutorial-hecho';

function tutorialVisto() {
  try {
    return localStorage.getItem(TUTORIAL_KEY) === '1';
  } catch (e) {
    return false;
  }
}

function marcarTutorial(v) {
  try {
    localStorage.setItem(TUTORIAL_KEY, v ? '1' : '0');
  } catch (e) { }
}

const TUTORIAL_PASOS = [
  {
    t: 'Bienvenido a ModLab',
    d: 'Creas charts y mods de Friday Night Funkin’ V-Slice en el teléfono. Puedes saltar este tutorial y repetirlo desde Herramientas.'
  },
  {
    t: 'Cargar la canción',
    d: 'Sube el instrumental (Inst.ogg) y, si quieres, las voces. Pon el nombre y el BPM. Sin instrumental no suena en el juego.'
  },
  {
    t: 'Poner notas',
    d: 'Toca el chart para colocar flechas. Usa Chartear para grabar al ritmo, o pon notas a mano. Deshacer y Rehacer están siempre visibles.'
  },
  {
    t: 'Eventos y mecánicas',
    d: 'En Eventos agregas cámara, textos, atacar/esquivar, etc. En Mecánicas configuras botones, vida y pantalla de muerte.'
  },
  {
    t: 'Escena horizontal',
    d: 'En modo horizontal editas personajes, objetos y cámara. Dos dedos = zoom o mover la vista.'
  },
  {
    t: 'Exportar',
    d: 'Herramientas → Revisar y exportar. Revisa avisos (audio, imágenes, charts vacíos) y guarda el .zip del mod en la carpeta mods del juego.'
  }
];

function tutorialMenu(paso) {
  const i = Math.max(0, Math.min(TUTORIAL_PASOS.length - 1, paso | 0));
  const p = TUTORIAL_PASOS[i];
  full('Tutorial (' + (i + 1) + '/' + TUTORIAL_PASOS.length + ')', box => {
    el(box, 'b', p.t);
    el(box, 'div', p.d);
    const g = el(box, 'div', null, 'grid');
    if (i > 0) btn(g, '← Anterior', () => tutorialMenu(i - 1));
    if (i < TUTORIAL_PASOS.length - 1) btn(g, 'Siguiente →', () => tutorialMenu(i + 1), 'main');
    else btn(g, '✔ Terminar', () => {
      marcarTutorial(true);
      closeModal();
      say('Tutorial listo. Puedes repetirlo en Herramientas.');
    }, 'main');
    btn(box, 'Saltar tutorial', () => {
      marcarTutorial(true);
      closeModal();
    });
    btn(box, 'Cerrar', closeModal);
  });
}

function talVezTutorial() {
  if (tutorialVisto()) return;
  setTimeout(() => {
    if (!tutorialVisto() && !modalEl) tutorialMenu(0);
  }, 600);
}

addEventListener('DOMContentLoaded', () => {
  /* enganchar al menú de herramientas cuando exista */
  const tryHook = () => {
    if (typeof window.herramientas !== 'function') return setTimeout(tryHook, 200);
    const base = window.herramientas;
    window.herramientas = function () {
      base();
      const box = modalEl?.querySelector('.box');
      if (!box) return;
      const g = typeof grupo === 'function' ? grupo(box, 'Ayuda') : el(box, 'div');
      if (typeof grupo === 'function') {
        /* grupo ya creó título */
      } else {
        el(box, 'b', 'Ayuda');
      }
      btn(g, '📖 Tutorial', () => tutorialMenu(0));
      btn(g, '📑 Plantillas', () => plantillasMenu());
      const main = box.querySelector('button.main');
      if (main) box.append(main);
    };
  };
  tryHook();
  /* ofrecer tutorial la primera vez tras cargar el editor */
  addEventListener('ml-listo', talVezTutorial);
});
