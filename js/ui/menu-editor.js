/* ---------- Editor del menú principal (solo mod exportado) ----------
 * Botones nativos (Story/Freeplay/Upgrade/Credits/Options):
 *   - Solo se REUBICAN. El skin/textura del juego no se cambia.
 * Texto suelto y botones custom: texto plano.
 * Previsualización: vertical u horizontal (como el menú del teléfono).
 */

const NATIVE_ACTIONS = new Set(['story', 'freeplay', 'credits', 'options', 'upgrade']);

const MENU_ACTIONS = [
  ['story', 'Story Mode (skin del juego)'],
  ['freeplay', 'Freeplay (skin del juego)'],
  ['credits', 'Credits (skin del juego)'],
  ['options', 'Options (skin del juego)'],
  ['upgrade', 'Upgrade (skin del juego)'],
  ['extra', 'Abrir apartado extra…'],
  ['song', 'Iniciar canción del extra…'],
  ['back', 'Regresar (atrás)'],
  ['none', 'Pantalla negra «No hay nada aún»'],
  ['text', 'Solo texto (sin acción)']
];

const NATIVE_LABEL = {
  story: 'STORY MODE',
  freeplay: 'FREEPLAY',
  upgrade: 'UPGRADE (NO ADS)',
  credits: 'CREDITS',
  options: 'OPTIONS'
};

function menuDefault() {
  return {
    pages: [{
      id: 'main',
      name: 'Principal',
      buttons: [
        { id: 'b-story', kind: 'native', text: 'STORY MODE', x: 0.5, y: 0.28, action: 'story' },
        { id: 'b-free', kind: 'native', text: 'FREEPLAY', x: 0.5, y: 0.42, action: 'freeplay' },
        { id: 'b-up', kind: 'native', text: 'UPGRADE (NO ADS)', x: 0.5, y: 0.56, action: 'upgrade' },
        { id: 'b-cr', kind: 'native', text: 'CREDITS', x: 0.5, y: 0.70, action: 'credits' }
      ]
    }],
    extras: [],
    navArrows: false
  };
}

function menuData() {
  if (!mod.mainMenu || !mod.mainMenu.pages || !mod.mainMenu.pages.length)
    mod.mainMenu = menuDefault();
  /* migrar botones viejos sin kind */
  for (const p of mod.mainMenu.pages) {
    for (const b of (p.buttons || [])) {
      if (!b.kind) b.kind = NATIVE_ACTIONS.has(b.action) ? 'native' : (b.action === 'text' ? 'text' : 'custom');
    }
  }
  return mod.mainMenu;
}

function menuSave() {
  try { save(); } catch (e) { }
}

function menuEditor(volver) {
  const data = menuData();
  let pageId = data.pages[0].id;
  let sel = null;
  let landscape = false;

  const pageOf = () => data.pages.find(p => p.id === pageId) || data.pages[0];
  const extraOf = id => (data.extras || []).find(e => e.id === id);

  full('Menú principal del juego', (box, close) => {
    el(box, 'div', 'Al exportar: los botones nativos (Story, Freeplay…) solo cambian de sitio; el skin del juego se conserva. Puedes añadir texto suelto y apartados extra.');

    const pageRow = el(box, 'div', null, 'grid');
    const refreshPageSel = () => {
      pageRow.textContent = '';
      const opts = [
        ...data.pages.map(p => [p.id, '📄 ' + p.name]),
        ...(data.extras || []).map(e => ['extra:' + e.id, '🧩 ' + e.name])
      ];
      const cur = pageId;
      const s = sel_(pageRow, 'Página / apartado', opts, cur);
      s.onchange = () => {
        pageId = s.value;
        sel = null;
        redraw();
      };
    };

    const orientRow = el(box, 'div', null, 'grid');
    const setOrientBtn = () => {
      orientRow.textContent = '';
      btn(orientRow, landscape ? '📱 Volver a vertical' : '🖥 Pantalla grande (horizontal)', () => {
        landscape = !landscape;
        applySize();
        paint();
        setOrientBtn();
      }, 'main');
    };

    const cn = el(box, 'canvas');
    const ctx = cn.getContext('2d');
    const applySize = () => {
      if (landscape) {
        cn.width = 640;
        cn.height = 360;
        cn.style.cssText = 'width:100%;max-width:640px;height:auto;aspect-ratio:16/9;background:#f5d547;border-radius:8px;touch-action:none;align-self:center';
      } else {
        cn.width = 360;
        cn.height = 480;
        cn.style.cssText = 'width:100%;max-width:360px;height:auto;aspect-ratio:3/4;background:#f5d547;border-radius:8px;touch-action:none;align-self:center';
      }
    };
    applySize();

    const items = () => {
      if (pageId.startsWith('extra:')) {
        const ex = extraOf(pageId.slice(6));
        return ex ? (ex.buttons || []) : [];
      }
      return pageOf().buttons || [];
    };

    const labelOf = b => {
      if (b.kind === 'native' || NATIVE_ACTIONS.has(b.action))
        return NATIVE_LABEL[b.action] || b.text || b.action;
      return b.text || (b.kind === 'text' ? 'Texto' : 'BOTÓN');
    };

    const hit = (mx, my) => {
      ctx.font = 'bold 20px system-ui,sans-serif';
      const list = items();
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        const bx = b.x * cn.width, by = b.y * cn.height;
        const tw = ctx.measureText(labelOf(b)).width || 80;
        const w = Math.max(100, tw + 24), h = 36;
        if (mx >= bx - w / 2 && mx <= bx + w / 2 && my >= by - h / 2 && my <= by + h / 2) return b;
      }
      return null;
    };

    const paint = () => {
      ctx.fillStyle = '#f5d547';
      ctx.fillRect(0, 0, cn.width, cn.height);
      ctx.strokeStyle = 'rgba(180,100,20,.2)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo((i * 97) % cn.width, 0);
        ctx.lineTo((i * 53) % cn.width, cn.height);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const b of items()) {
        const bx = b.x * cn.width, by = b.y * cn.height;
        const label = labelOf(b);
        const isNative = b.kind === 'native' || NATIVE_ACTIONS.has(b.action);
        const isText = b.kind === 'text' || b.action === 'text';
        ctx.font = isNative ? 'bold 26px system-ui,sans-serif' : (isText ? '18px system-ui,sans-serif' : 'bold 20px system-ui,sans-serif');
        const tw = ctx.measureText(label).width;
        const w = Math.max(100, tw + 28), h = isNative ? 44 : 36;
        if (sel && sel.id === b.id) {
          ctx.fillStyle = 'rgba(0,80,200,.2)';
          ctx.fillRect(bx - w / 2 - 6, by - h / 2 - 6, w + 12, h + 12);
          ctx.strokeStyle = '#06f';
          ctx.lineWidth = 2;
          ctx.strokeRect(bx - w / 2 - 6, by - h / 2 - 6, w + 12, h + 12);
        }
        if (isNative) {
          /* imitar skin del juego: relleno + borde grueso */
          ctx.fillStyle = '#000';
          ctx.fillText(label, bx + 3, by + 3);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 6;
          ctx.strokeText(label, bx, by);
          ctx.fillStyle = '#fff';
          ctx.fillText(label, bx, by);
        } else if (isText) {
          ctx.fillStyle = '#222';
          ctx.fillText(label, bx, by);
        } else {
          ctx.fillStyle = '#000';
          ctx.fillText(label, bx + 2, by + 2);
          ctx.fillStyle = '#ffe';
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 3;
          ctx.strokeText(label, bx, by);
          ctx.fillText(label, bx, by);
        }
      }
      if (!items().length) {
        ctx.fillStyle = '#333';
        ctx.font = '16px system-ui';
        ctx.fillText('Sin botones — agrega uno', cn.width / 2, cn.height / 2);
      }
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.font = '11px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText(landscape ? 'Horizontal (como el menú del juego)' : 'Vertical', 8, 14);
    };

    let dragging = null, ox = 0, oy = 0;
    const pos = e => {
      const r = cn.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return {
        x: (t.clientX - r.left) * (cn.width / r.width),
        y: (t.clientY - r.top) * (cn.height / r.height)
      };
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
    cn.onpointerup = () => {
      dragging = null;
      menuSave();
    };

    const panel = el(box, 'div', '');
    const editPanel = () => {
      panel.textContent = '';
      if (!sel) {
        el(panel, 'div', 'Toca un botón en la vista para moverlo o editarlo.');
        return;
      }
      const isNative = sel.kind === 'native' || NATIVE_ACTIONS.has(sel.action);
      const isText = sel.kind === 'text' || sel.action === 'text';

      if (isNative) {
        el(panel, 'b', 'Botón del juego: ' + (NATIVE_LABEL[sel.action] || sel.action));
        el(panel, 'div', 'Solo se mueve de sitio. El dibujo/skin lo pone el juego; aquí no se cambia el texto real.');
        el(panel, 'div', 'Acción fija: ' + sel.action);
      } else if (isText) {
        el(panel, 'b', 'Texto suelto');
        const ti = inp_(panel, 'Texto', 'text', sel.text || '');
        ti.oninput = () => { sel.text = ti.value; paint(); };
        ti.onchange = () => menuSave();
      } else {
        el(panel, 'b', 'Botón personalizado');
        const ti = inp_(panel, 'Texto', 'text', sel.text || '');
        ti.oninput = () => { sel.text = ti.value; paint(); };
        ti.onchange = () => menuSave();
        const actOpts = MENU_ACTIONS.filter(([v]) => !NATIVE_ACTIONS.has(v) || v === sel.action);
        const act = sel_(panel, 'Al tocarlo', actOpts, sel.action || 'none');
        act.onchange = () => {
          sel.action = act.value;
          if (act.value === 'text') sel.kind = 'text';
          editPanel();
          menuSave();
        };
        if (sel.action === 'extra') {
          const exOpts = (data.extras || []).map(e => [e.id, e.name]);
          if (!exOpts.length) el(panel, 'div', 'Crea un apartado extra primero.');
          else {
            const es = sel_(panel, '¿Cuál apartado?', exOpts, sel.target || exOpts[0][0]);
            es.onchange = () => { sel.target = es.value; menuSave(); };
            sel.target = sel.target || exOpts[0][0];
          }
        }
        if (sel.action === 'song') {
          const songs = (mod.songs || []).map(q => [q.id, q.name || q.id]);
          if (!songs.length) el(panel, 'div', 'No hay canciones.');
          else {
            const ss = sel_(panel, 'Canción', songs, sel.target || songs[0][0]);
            ss.onchange = () => { sel.target = ss.value; menuSave(); };
            sel.target = sel.target || songs[0][0];
          }
          const hide = sel_(panel, '¿También en Freeplay?', [['1', 'Sí'], ['0', 'No']], sel.hideFreeplay ? '0' : '1');
          hide.onchange = () => { sel.hideFreeplay = hide.value === '0'; menuSave(); };
        }
      }

      btn(panel, '🗑 Quitar de la plantilla', () => {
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
    btn(tools, '➕ Botón nativo del juego', () => {
      const faltan = [...NATIVE_ACTIONS].filter(a => !items().some(b => b.action === a));
      if (!faltan.length) return say('Ya están todos los nativos en esta página');
      const a = faltan[0];
      const b = {
        id: 'n-' + a + '-' + Date.now(),
        kind: 'native',
        text: NATIVE_LABEL[a],
        x: 0.5,
        y: 0.5,
        action: a
      };
      items().push(b);
      sel = b;
      paint();
      editPanel();
      menuSave();
    });
    btn(tools, '🔤 Añadir texto', () => {
      const b = {
        id: 't' + Date.now(),
        kind: 'text',
        text: 'Texto nuevo',
        x: 0.5,
        y: 0.5,
        action: 'text'
      };
      items().push(b);
      sel = b;
      paint();
      editPanel();
      menuSave();
    });
    btn(tools, '➕ Botón personalizado', () => {
      const b = {
        id: 'c' + Date.now(),
        kind: 'custom',
        text: 'NUEVO',
        x: 0.5,
        y: 0.55,
        action: 'none'
      };
      items().push(b);
      if (pageId.startsWith('extra:')) {
        const ex = extraOf(pageId.slice(6));
        if (ex && !(ex.buttons || []).some(x => x.action === 'back'))
          ex.buttons.push({ id: 'back-' + ex.id, kind: 'custom', text: '← REGRESAR', x: 0.5, y: 0.9, action: 'back' });
      }
      sel = b;
      paint();
      editPanel();
      menuSave();
    });
    btn(tools, '📄 Restaurar plantilla principal', () => {
      data.pages = menuDefault().pages;
      pageId = 'main';
      sel = null;
      redraw();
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
          { id: 'title-' + id, kind: 'text', text: name, x: 0.5, y: 0.15, action: 'text' },
          { id: 'back-' + id, kind: 'custom', text: '← REGRESAR', x: 0.5, y: 0.9, action: 'back' }
        ],
        songs: []
      });
      pageId = 'extra:' + id;
      sel = null;
      redraw();
      menuSave();
    });
    if ((data.extras || []).length) {
      btn(tools, '🗑 Borrar apartado extra actual', () => {
        if (!pageId.startsWith('extra:')) return say('Elige un apartado extra');
        data.extras = data.extras.filter(e => e.id !== pageId.slice(6));
        pageId = 'main';
        sel = null;
        redraw();
        menuSave();
      });
    }

    const navBtn = sel_(box, 'Botones ↑↓ de selección (opcional)', [['0', 'No'], ['1', 'Sí']], data.navArrows ? '1' : '0');
    navBtn.onchange = () => { data.navArrows = navBtn.value === '1'; menuSave(); };

    const redraw = () => {
      refreshPageSel();
      applySize();
      paint();
      editPanel();
    };

    setOrientBtn();
    refreshPageSel();
    paint();
    editPanel();

    btn(box, '💾 Guardar y volver', () => {
      menuSave();
      say('Menú guardado');
      (volver || styleMenu)();
    }, 'main');
    btn(box, 'Cerrar', () => {
      landscape = false;
      close();
    });
  });
}

/* Export: JSON + script que REUBICA botones nativos por acción (sin cambiar skin) */
function menuExportScript() {
  const data = menuData();
  if (!data || !data.pages) return null;
  const main = (data.pages.find(p => p.id === 'main') || data.pages[0]).buttons || [];
  const natives = main.filter(b => b.kind === 'native' || NATIVE_ACTIONS.has(b.action));
  const positions = {};
  for (const b of natives) positions[b.action] = { x: +b.x || 0.5, y: +b.y || 0.5 };
  const posLines = Object.entries(positions).map(([a, p]) =>
    `            if (act == "${a}") { nx = w * ${Number(p.x)}; ny = h * ${Number(p.y)}; }`
  ).join('\n');

  /* Igual que MarioMadnessOptionsMenu: página en Options + intento MainMenu */
  return `import Std;
import Reflect;
import flixel.FlxG;
import flixel.text.FlxText;
import funkin.modding.module.Module;
import funkin.ui.options.OptionsState;
import funkin.ui.options.PreferencesMenu;
import funkin.save.Save;
import StringTools;

using StringTools;

class ModLabMainMenu extends Module {
  function new() {
    super("modlab-main-menu");
  }

  override function onStateChangeEnd(e:Dynamic) {
    super.onStateChangeEnd(e);
    try {
      if (Std.isOfType(e.targetState, OptionsState)) buildOptionsPage(e.targetState);
    } catch (err:Dynamic) {}
    try {
      applyMainMenu(e.targetState);
    } catch (err2:Dynamic) {}
  }

  override function onUpdate(event) {
    super.onUpdate(event);
    try { applyMainMenu(FlxG.state); } catch (e:Dynamic) {}
  }

  /* --- Options (patrón Mario Madness) --- */
  function buildOptionsPage(state:Dynamic) {
    var codex = Reflect.field(state, "optionsCodex");
    if (codex == null) return;
    var pages = Reflect.field(codex, "pages");
    if (pages == null) return;
    if (pages.exists("ModLab Menu")) return;

    var mainPage = pages.get("options");
    if (mainPage == null) return;

    var myMenu:PreferencesMenu = new PreferencesMenu();
    codex.addPage("ModLab Menu", myMenu);
    myMenu.items.clear();
    myMenu.preferenceItems.clear();
    myMenu.preferenceDesc = [];
    myMenu.onExit.add(function() {
      var cur = FlxG.state;
      var c2 = Reflect.field(cur, "optionsCodex");
      if (c2 != null) c2.switchPage("options");
      else {
        try { FlxG.switchState(Type.createInstance(Type.resolveClass("funkin.ui.mainmenu.MainMenuState"), [])); } catch (e:Dynamic) {}
      }
    });
    myMenu.createPrefItemCheckbox(
      "ModLab menu layout",
      "Layout exported from ModLab (positions in data/modlab/main-menu.json).",
      function(val:Bool) {},
      true
    );

    var already = false;
    try {
      for (item in mainPage.items.members) {
        if (item != null && item.label != null && item.label.text == "ModLab Menu") already = true;
      }
    } catch (e:Dynamic) {}
    if (!already) {
      try {
        mainPage.createItem("ModLab Menu", function() {
          var c3 = Reflect.field(FlxG.state, "optionsCodex");
          if (c3 != null) c3.switchPage("ModLab Menu");
        });
        var newItem = mainPage.items.members.pop();
        mainPage.items.members.insert(0, newItem);
        for (i in 0...mainPage.items.members.length) {
          mainPage.items.members[i].y = 100 + (i * 100);
        }
      } catch (e:Dynamic) {}
    }
  }

  /* --- Main menu reposition (si el state expone textos) --- */
  function applyMainMenu(state:Dynamic) {
    if (state == null) return;
    var name:String = null;
    try { name = Type.getClassName(Type.getClass(state)); } catch (e:Dynamic) { return; }
    if (name == null) return;
    var lowName = name.toLowerCase();
    if (lowName.indexOf("mainmenu") < 0) return;

    var w:Float = FlxG.width;
    var h:Float = FlxG.height;
    tryMoveList(state, "menuItems", w, h);
    tryMoveList(state, "items", w, h);
    try {
      var members:Dynamic = state.members;
      if (members != null) for (m in members) moveIfMatch(m, w, h);
    } catch (e:Dynamic) {}
  }

  function tryMoveList(state:Dynamic, field:String, w:Float, h:Float) {
    try {
      var list:Dynamic = Reflect.field(state, field);
      if (list == null) return;
      var arr:Dynamic = null;
      try { arr = list.members; } catch (e:Dynamic) { arr = list; }
      if (arr == null) return;
      for (m in arr) moveIfMatch(m, w, h);
    } catch (e:Dynamic) {}
  }

  function moveIfMatch(m:Dynamic, w:Float, h:Float) {
    if (m == null) return;
    var txt:String = null;
    try {
      if (Std.isOfType(m, FlxText)) txt = (cast m:FlxText).text;
    } catch (e:Dynamic) {}
    if (txt == null) {
      try {
        var lab = Reflect.field(m, "label");
        if (lab != null) txt = Std.string(Reflect.field(lab, "text"));
      } catch (e:Dynamic) {}
    }
    if (txt == null) {
      try { txt = Std.string(Reflect.field(m, "name")); } catch (e:Dynamic) {}
    }
    if (txt == null) return;
    var low = txt.toLowerCase();
    var act:String = null;
    if (low.indexOf("story") >= 0) act = "story";
    else if (low.indexOf("free") >= 0) act = "freeplay";
    else if (low.indexOf("upgrade") >= 0 || low.indexOf("no ads") >= 0) act = "upgrade";
    else if (low.indexOf("credit") >= 0) act = "credits";
    else if (low.indexOf("option") >= 0) act = "options";
    if (act == null) return;
    var nx:Float = w * 0.5;
    var ny:Float = h * 0.5;
${posLines}
    try {
      var mw:Float = 0; var mh:Float = 0;
      try { mw = m.width; mh = m.height; } catch (e:Dynamic) {}
      m.x = nx - mw / 2;
      m.y = ny - mh / 2;
    } catch (e:Dynamic) {}
  }
}
`;
}

async function menuExport(add) {
  const data = menuData();
  if (!data) return;
  add('data/modlab/main-menu.json', enc(JSON.stringify(data, null, 2)));
  const code = menuExportScript();
  if (code) add('scripts/modlab-main-menu.hxc', enc(code));
}
