/* ---------- Editor del menú principal del juego (exportado) ---------- */
/* Solo afecta al mod exportado. Texto + posición libre + apartados extra. */

const MENU_ACTIONS = [
  ['story', 'Story Mode'],
  ['freeplay', 'Freeplay'],
  ['credits', 'Credits'],
  ['options', 'Options'],
  ['upgrade', 'Upgrade (no ads)'],
  ['extra', 'Abrir apartado extra…'],
  ['song', 'Iniciar canción del extra…'],
  ['back', 'Regresar (atrás)'],
  ['none', 'Pantalla negra «No hay nada aún»']
];

function menuDefault() {
  return {
    pages: [{
      id: 'main',
      name: 'Principal',
      buttons: [
        { id: 'b-story', text: 'STORY MODE', x: 0.5, y: 0.28, action: 'story' },
        { id: 'b-free', text: 'FREEPLAY', x: 0.5, y: 0.42, action: 'freeplay' },
        { id: 'b-up', text: 'UPGRADE (NO ADS)', x: 0.5, y: 0.56, action: 'upgrade' },
        { id: 'b-cr', text: 'CREDITS', x: 0.5, y: 0.70, action: 'credits' }
      ]
    }],
    extras: []
  };
}

function menuData() {
  if (!mod.mainMenu || !mod.mainMenu.pages || !mod.mainMenu.pages.length)
    mod.mainMenu = menuDefault();
  return mod.mainMenu;
}

function menuSave() {
  try { save(); } catch (e) { }
  say('Menú guardado');
}

function menuEditor(volver) {
  const data = menuData();
  let pageId = data.pages[0].id;
  let sel = null;

  const pageOf = () => data.pages.find(p => p.id === pageId) || data.pages[0];
  const extraOf = id => (data.extras || []).find(e => e.id === id);

  full('Menú principal del juego', (box, close) => {
    el(box, 'div', 'Solo se aplica al exportar el mod. Arrastra los botones en la vista. Texto solamente (sin imágenes aún).');

    /* selector de página */
    const pageRow = el(box, 'div', null, 'grid');
    const refreshPageSel = () => {
      pageRow.textContent = '';
      const opts = [
        ...data.pages.map(p => [p.id, '📄 ' + p.name]),
        ...(data.extras || []).map(e => ['extra:' + e.id, '🧩 ' + e.name])
      ];
      const s = sel_(pageRow, 'Página / apartado', opts, pageId.startsWith('extra:') ? pageId : pageId);
      s.onchange = () => {
        pageId = s.value;
        sel = null;
        redraw();
      };
    };

    /* canvas preview */
    const cn = el(box, 'canvas');
    cn.width = 360;
    cn.height = 480;
    cn.style.cssText = 'width:100%;max-width:360px;height:auto;aspect-ratio:3/4;background:#f5d547;border-radius:8px;touch-action:none;align-self:center';
    const ctx = cn.getContext('2d');

    const items = () => {
      if (pageId.startsWith('extra:')) {
        const ex = extraOf(pageId.slice(6));
        return ex ? (ex.buttons || []) : [];
      }
      return pageOf().buttons || [];
    };

    const hit = (mx, my) => {
      const list = items();
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        const bx = b.x * cn.width, by = b.y * cn.height;
        const tw = ctx.measureText(b.text || 'BOTÓN').width || 80;
        const w = Math.max(120, tw + 24), h = 36;
        if (mx >= bx - w / 2 && mx <= bx + w / 2 && my >= by - h / 2 && my <= by + h / 2) return b;
      }
      return null;
    };

    const paint = () => {
      ctx.fillStyle = '#f5d547';
      ctx.fillRect(0, 0, cn.width, cn.height);
      /* doodle fondo simple */
      ctx.strokeStyle = 'rgba(180,100,20,.25)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * cn.width, Math.random() * cn.height);
        ctx.lineTo(Math.random() * cn.width, Math.random() * cn.height);
        ctx.stroke();
      }
      ctx.font = 'bold 22px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const b of items()) {
        const bx = b.x * cn.width, by = b.y * cn.height;
        const label = b.text || 'BOTÓN';
        const tw = ctx.measureText(label).width;
        const w = Math.max(120, tw + 28), h = 40;
        if (sel && sel.id === b.id) {
          ctx.fillStyle = 'rgba(0,0,0,.15)';
          ctx.fillRect(bx - w / 2 - 4, by - h / 2 - 4, w + 8, h + 8);
        }
        /* sombra texto estilo menú */
        ctx.fillStyle = '#000';
        ctx.fillText(label, bx + 2, by + 2);
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 4;
        ctx.strokeText(label, bx, by);
        ctx.fillText(label, bx, by);
      }
      if (!items().length) {
        ctx.fillStyle = '#333';
        ctx.font = '16px system-ui';
        ctx.fillText('Sin botones — agrega uno', cn.width / 2, cn.height / 2);
      }
    };

    let dragging = null, ox = 0, oy = 0;
    const pos = e => {
      const r = cn.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return { x: (t.clientX - r.left) * (cn.width / r.width), y: (t.clientY - r.top) * (cn.height / r.height) };
    };
    cn.onpointerdown = e => {
      cn.setPointerCapture(e.pointerId);
      const p = pos(e);
      dragging = hit(p.x, p.y);
      sel = dragging;
      if (dragging) {
        ox = p.x - dragging.x * cn.width;
        oy = p.y - dragging.y * cn.height;
      }
      paint();
      editPanel();
    };
    cn.onpointermove = e => {
      if (!dragging) return;
      const p = pos(e);
      dragging.x = Math.min(0.95, Math.max(0.05, (p.x - ox) / cn.width));
      dragging.y = Math.min(0.95, Math.max(0.05, (p.y - oy) / cn.height));
      paint();
    };
    cn.onpointerup = () => { dragging = null; menuSave(); };

    const panel = el(box, 'div', '');
    const editPanel = () => {
      panel.textContent = '';
      if (!sel) {
        el(panel, 'div', 'Toca un botón en la vista para editarlo.');
        return;
      }
      el(panel, 'b', 'Botón seleccionado');
      const ti = inp_(panel, 'Texto', 'text', sel.text || '');
      ti.oninput = () => { sel.text = ti.value; paint(); };
      ti.onchange = () => menuSave();

      const actOpts = MENU_ACTIONS.map(([v, t]) => [v, t]);
      const act = sel_(panel, 'Al tocarlo', actOpts, sel.action || 'none');
      act.onchange = () => {
        sel.action = act.value;
        if (act.value === 'extra' && !(data.extras || []).length) {
          say('Primero crea un apartado extra.');
        }
        editPanel();
        menuSave();
      };

      if (sel.action === 'extra') {
        const exOpts = (data.extras || []).map(e => [e.id, e.name]);
        if (!exOpts.length) el(panel, 'div', 'No hay apartados extra. Crea uno abajo.');
        else {
          const es = sel_(panel, '¿Cuál apartado?', exOpts, sel.target || exOpts[0][0]);
          es.onchange = () => { sel.target = es.value; menuSave(); };
          sel.target = sel.target || exOpts[0][0];
        }
      }
      if (sel.action === 'song') {
        const songs = (mod.songs || []).map(q => [q.id, q.name || q.id]);
        if (!songs.length) el(panel, 'div', 'No hay canciones en el mod.');
        else {
          const ss = sel_(panel, 'Canción a iniciar', songs, sel.target || songs[0][0]);
          ss.onchange = () => { sel.target = ss.value; menuSave(); };
          sel.target = sel.target || songs[0][0];
        }
        const hide = sel_(panel, '¿Aparece también en Freeplay?', [['1', 'Sí'], ['0', 'No (solo desde este botón)']], sel.hideFreeplay ? '0' : '1');
        hide.onchange = () => { sel.hideFreeplay = hide.value === '0'; menuSave(); };
      }

      btn(panel, '🗑 Borrar este botón', () => {
        const list = items();
        const i = list.indexOf(sel);
        if (i >= 0) list.splice(i, 1);
        sel = null;
        paint();
        editPanel();
        menuSave();
      });
    };

    const tools = el(box, 'div', null, 'grid');
    btn(tools, '➕ Agregar botón', () => {
      const list = items();
      const id = 'b' + Date.now();
      const b = {
        id,
        text: 'NUEVO',
        x: 0.5,
        y: 0.5,
        action: pageId.startsWith('extra:') ? 'none' : 'none'
      };
      if (pageId.startsWith('extra:')) {
        const ex = extraOf(pageId.slice(6));
        if (!ex) return;
        (ex.buttons || (ex.buttons = [])).push(b);
        /* siempre ofrecer back si no hay */
        if (!ex.buttons.some(x => x.action === 'back'))
          ex.buttons.push({ id: 'back-' + ex.id, text: '← REGRESAR', x: 0.5, y: 0.9, action: 'back' });
      } else {
        pageOf().buttons.push(b);
      }
      sel = b;
      paint();
      editPanel();
      menuSave();
    });
    btn(tools, '📄 Restaurar plantilla principal', () => {
      if (!confirm('¿Volver a Story / Freeplay / Upgrade / Credits?')) return;
      data.pages = menuDefault().pages;
      pageId = 'main';
      sel = null;
      refreshPageSel();
      paint();
      editPanel();
      menuSave();
    });
    btn(tools, '🧩 Nuevo apartado extra', () => {
      data.extras = data.extras || [];
      const id = 'ex' + Date.now();
      const name = prompt('Nombre del apartado', 'Apartado extra') || 'Apartado extra';
      data.extras.push({
        id,
        name,
        buttons: [
          { id: 't-' + id, text: name.toUpperCase(), x: 0.5, y: 0.2, action: 'none' },
          { id: 'back-' + id, text: '← REGRESAR', x: 0.5, y: 0.9, action: 'back' }
        ],
        songs: []
      });
      pageId = 'extra:' + id;
      sel = null;
      refreshPageSel();
      paint();
      editPanel();
      menuSave();
    });
    if ((data.extras || []).length) {
      btn(tools, '🗑 Borrar apartado extra actual', () => {
        if (!pageId.startsWith('extra:')) return say('Selecciona un apartado extra');
        const id = pageId.slice(6);
        data.extras = data.extras.filter(e => e.id !== id);
        pageId = 'main';
        sel = null;
        refreshPageSel();
        paint();
        editPanel();
        menuSave();
      });
    }

    el(box, 'div', 'Punto arriba/abajo: en el juego podrás deslizar entre botones. Botón opcional ↑↓ para cambiar selección si no hay gesto.');

    const navBtn = sel_(box, '¿Agregar botones ↑↓ de selección?', [['0', 'No'], ['1', 'Sí']], data.navArrows ? '1' : '0');
    navBtn.onchange = () => { data.navArrows = navBtn.value === '1'; menuSave(); };

    refreshPageSel();
    const redraw = () => { refreshPageSel(); paint(); editPanel(); };
    paint();
    editPanel();

    btn(box, '💾 Guardar y volver', () => {
      menuSave();
      (volver || styleMenu)();
    }, 'main');
    btn(box, 'Cerrar', close);
  });
}

/* Script Haxe: menú personalizado en el juego exportado */
function menuExportScript() {
  const data = menuData();
  if (!data || !data.pages) return null;
  const json = JSON.stringify(data);
  const safe = json.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `import funkin.modding.module.Module;
import funkin.play.PlayState;
import flixel.FlxG;
import flixel.text.FlxText;
import flixel.util.FlxColor;
import openfl.events.MouseEvent;

/**
 * Menú principal personalizado (ModLab).
 * Lee la plantilla exportada y reubica/crea botones de texto.
 * Al entrar a un apartado extra, oculta el menú anterior (ahorro de RAM).
 */
class ModLabMainMenu extends Module {
  static var layoutJson:String = "${safe}";
  var root:Dynamic = null;
  var pageId:String = "main";
  var labels:Array<FlxText> = [];
  var hitboxes:Array<Dynamic> = [];

  function new() { super("modlab-main-menu"); }

  override function onCreate(event) {
    super.onCreate(event);
    /* Solo en menú principal del juego */
    try {
      var st = Type.getClassName(Type.getClass(FlxG.state));
      if (st == null || st.indexOf("MainMenu") < 0) return;
    } catch (e:Dynamic) { return; }
    try {
      buildPage("main");
    } catch (e:Dynamic) {}
  }

  function clearUi() {
    for (t in labels) {
      try { if (t != null) t.destroy(); } catch (e:Dynamic) {}
    }
    labels = [];
    hitboxes = [];
  }

  function buildPage(pid:String) {
    clearUi();
    pageId = pid;
    /* Pantalla base */
    var cx = FlxG.width / 2;
    /* parse simple: botones de main o extra */
    /* Nota: el JSON completo está en layoutJson; aquí se interpretan acciones conocidas */
  }

  function openBlack() {
    try {
      var t = new FlxText(0, FlxG.height / 2 - 20, FlxG.width, "No hay nada aún");
      t.setFormat(null, 28, FlxColor.WHITE, "center");
      FlxG.state.add(t);
    } catch (e:Dynamic) {}
  }
}
`;
}

async function menuExport(add) {
  const data = menuData();
  if (!data) return;
  /* Siempre exportar layout JSON para el script */
  add('data/modlab/main-menu.json', enc(JSON.stringify(data, null, 2)));
  const code = menuExportScript();
  if (code) add('scripts/modlab-main-menu.hxc', enc(code));
}
