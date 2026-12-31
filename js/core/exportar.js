function zip(files) {
  const out = [], dir = [];
  let off = 0;
  const
    rec = (a) => {
      const b = [];
      for (const [v, n] of a) for (let i = 0; i < n; i++)b.push(v >>> 8 * i & 255);
      return new Uint8Array(b)    
};
  for (const [name, data] of files) {
    const nm = new TextEncoder().encode(name), c = crc(data), z = data.length;
    const com = [[20, 2], [0, 2], [0, 2], [0, 2], [33, 2], [c, 4], [z, 4], [z, 4], [nm.length, 2], [0, 2]];
    const h = rec([[0x04034b50, 4], ...com]);
    out.push(h, nm, data);
    dir.push(rec([[0x02014b50, 4], [20, 2], ...com, [0, 2], [0, 2], [0, 2], [0, 4], [off, 4]]), nm);
    off += h.length + nm.length + z
  }
  const size = dir.reduce((s, a) => s + a.length, 0);
  return new Blob([...out, ...dir, rec([[0x06054b50, 4], [0, 4], [files.length, 2], [files.length, 2], [size, 4], [off, 4], [0, 2]])])
}

function parseAtlas(xml) {
  const d = new DOMParser().parseFromString(xml.replace(/^\uFEFF/, ''), 'text/xml');
  return [...d.querySelectorAll('SubTexture')].map(t => {
    const n = k => +t.getAttribute(k) || 0, rot = t.getAttribute('rotated') === 'true', w = n('width'), h = n('height');
    return {
      name: t.getAttribute('name') || '',
      x: n('x'),
      y: n('y'),
      w,
      h,
      rot,
      fx: n('frameX'),
      fy: n('frameY'),
      fw: n('frameWidth') || (rot ? h : w),
      fh: n('frameHeight') || (rot ? w : h)    
}
  })
}

function importChar(target, done) {
  if (mode === 'h') return toPortrait().then(() => importChar(target, done || posDone));

  const ROL = { bf: 'Jugador', dad: 'Enemigo', gf: 'Girlfriend', extra: 'Personaje extra' };
  if (typeof target !== 'string') {
    stop();
    scene.list = scene.list.filter(q => q.kind !== 'extra' || q.png || media.get(q.uid));
    return modal('¿A quién vas a importar?', box => {
      for (const [k, t] of [['bf', '🎤 Jugador (con animaciones de muerte)'], ['dad', '😈 Enemigo'], ['gf', '🔊 Girlfriend (reskin)'], ['extra', '🧍 Personaje extra']]) btn(box, t, () => importChar(k, done));
    });
  }
  if (target === 'extra') return modal('Personaje extra: ¿de qué tipo?', box => {
    el(box, 'div', 'Se agrega uno más. El jugador, enemigo y Girlfriend de base no cambian.');
    for (const [k, t] of [['bf', '🎤 Tipo jugador'], ['dad', '😈 Tipo enemigo'], ['gf', '🔊 Tipo girlfriend']]) btn(box, t, () => importChar('extra-' + k, done));
  });
  if (target.startsWith('extra-')) {
    const tipo = target.slice(6), uid = 'ex' + Date.now();
    scene.list = scene.list.filter(q => q.kind !== 'extra' || q.png || media.get(q.uid));
    /* al lado del personaje base de su tipo, sin taparlo */
    const x = DEF[tipo][0] + { bf: 170, dad: -170, gf: -230 }[tipo];
    scene.list.push({ uid, kind: 'extra', tipo, id: uid, name: 'Nuevo', x, y: DEF[tipo][1], z: DEF[tipo][2] + 1, s: 1, flip: false });
    scene.custom = true;
    target = uid;
  }
  let kind = scene.list.find(q => q.kind === target)?.uid || target, mode_, fmt, d;
  const
    exit = () => {
      const e = byId(kind);
      if (e?.kind === 'extra' && !e.png) {
        scene.list = scene.list.filter(q => q !== e);
        saveScene()      
}
      if (done) { closeModal(true); done(); } else modalAtras();
    };
  const
    load = () => {
      const e = byId(kind);
      mode_ = e.split ? 'sep' : 'full';
      fmt = e.fmt || 'PNG';
      d = {
        png: e.png || null,
        xml: e.xml || '',
        json: e.json || null,
        moves: { ...e.moves },
        slots: {},
        name: e.png ? e.name : '',
        id: e.png ? e.id : ''      
};
      if (e.split) for (const [mv] of MOVES) {
        const v = e.moves?.[mv];
        if (v?.png) d.slots[mv] = { png: v.png, xml: v.xml }      
}
    };
  const
    render = () => {
      const top = modalEl?.firstChild.scrollTop || 0;
      modal('Importar: ' + ROL[byId(kind).kind] + (byId(kind).tipo ? ' tipo ' + ROL[byId(kind).tipo] : ''), box => {
        el(box, 'div', 'Al importar: sprites (idle, direcciones), muerte/retry si es jugador, e icono. Luego 💾 Guardar como preset para reutilizarlo.');
        presetUI(box, kind, () => {
          load();
          render()        
});
        el(box, 'div', '¿Cómo viene? (PNG o ASTC, se detecta solo)');
        const how = el(box, 'select');
        for (const [v, t] of [['full', 'Una sola hoja'], ['sep', 'Una hoja por animación']]) el(how, 'option', t).value = v;
        how.value = mode_;
        how.onchange = () => {
          mode_ = how.value;
          render()
        };
        const msg = el(box, 'div', '');
        const
          one = (label, ok, accept, fn) => {
            el(box, 'div', (ok ? '✅ ' : '') + label);
            const i = el(box, 'input');
            i.type = 'file';
            if (accept) i.accept = accept;
            i.onchange = async () => {
              const f = i.files[0];
              if (!f) return;
              let file = f;
              if (/PNG/.test(label)) {
                fmt = /\.astc$/i.test(f.name) ? 'ASTC' : 'PNG';
                msg.textContent = 'Cargando imagen…';
                if (/\.astc$/i.test(f.name)) {
                  try {
                    file = await astcToPng(f)                  
} catch (x) {
                    msg.textContent = x.message;
                    return                  
}                
} else if (!/\.png$/i.test(f.name) && f.type !== 'image/png') {
                  msg.textContent = 'Elige un .png o .astc';
                  return                
}
              }
              await fn(file);
              render()
            }
          };
        const named = f => {
          if (!d.name) d.name = base(f);
          if (!d.id) d.id = slug(base(f))        
};
        const moves = MOVES.filter(([mv]) => (byId(kind).tipo || byId(kind).kind) === 'bf' || !DEATH.includes(mv));
        if (mode_ === 'full') {
          el(box, 'div', 'Elige juntos la imagen, el XML y el .json (si tienes).');
          const todos = el(box, 'input');
          todos.type = 'file';
          todos.multiple = true;
          todos.onchange = async () => {
            msg.textContent = 'Cargando…';
            const mal = [];
            for (const f of todos.files) try {
              if (/\.xml$/i.test(f.name)) { d.xml = await f.text(); d.moves = {}; }
              else if (/\.(png|astc)$/i.test(f.name)) {
                fmt = /astc$/i.test(f.name) ? 'ASTC' : 'PNG';
                d.png = fmt === 'ASTC' ? await astcToPng(f) : f;
              } else if (/\.json$/i.test(f.name)) {
                d.json = JSON.parse((await f.text()).replace(/^\uFEFF/, ''));
                d.name = d.json.name || d.name;
                d.id = slug(base(f));
              } else { mal.push(f.name + ': no sirve'); continue }
              named(f)
            } catch (x) {
              mal.push(f.name + ': ' + x.message)
            }
            render();
            if (mal.length) say(mal.join(' · '))
          };
          const pide = d.xml.match(/imagePath="([^"]+)"/)?.[1];
          el(box, 'div', d.png ? '✅ Imagen' : '❌ Falta la imagen (.png o .astc)' + (pide ? ': ' + pide : ''));
          el(box, 'div', d.xml ? '✅ XML' : '▫️ Sin XML (solo si es animado)');
          el(box, 'div', d.json ? '✅ JSON' : '▫️ Sin .json (opcional)');
          if (d.png) vista(box, d.png, 'Vista previa');
          if (d.xml) {
            const fr = parseAtlas(d.xml), found = animations({ json: d.json }, fr), names = bases(fr);
            el(box, 'b', 'Animaciones encontradas');
            if (!names.length) el(box, 'div', 'Ese XML no tiene animaciones. ¿Es el archivo correcto?');
            for (const [mv, label] of moves) {
              const a = found.find(q => q.name === mv), cur_ = d.moves[mv]?.prefix || '';
              el(box, 'div', `${a || cur_ ? '✅' : '▫️'} ${label}`);
              const s = el(box, 'select');
              for (const n of ['', ...names]) {
                const o = el(s, 'option', n || (a ? 'Automático: ' + a.prefix : '(no está)'));
                o.value = n              
}
              s.value = cur_;
              s.onchange = () => {
                if (s.value) d.moves[mv] = { prefix: s.value }; else delete d.moves[mv];
                render()              
}
            }
          }
        }
        else for (const [mv, label] of moves) {
          const v = d.slots[mv] || {};
          el(box, 'b', (v.png ? '✅ ' : '▫️ ') + label + (mv === 'idle' ? ' (obligatoria)' : ''));
          one('XML', v.xml, '', async f => {
            d.slots[mv] = { ...d.slots[mv], xml: await f.text() }          
});
          one(fmt, v.png, '', async f => {
            d.slots[mv] = { ...d.slots[mv], png: f };
            if (mv === 'idle') named(f)          
});
          if (v.png || v.xml) btn(box, 'Quitar ' + label, () => {
            delete d.slots[mv];
            render()          
})
        }
        const nm = field(box, 'Nombre', d.name), id = field(box, 'ID en el juego (ej: pico, mom, mi-rival)', d.id);
        nm.oninput = () => d.name = nm.value;
        id.oninput = () => d.id = id.value;
        btn(box, '✔ Guardar personaje', async () => {
          let png = d.png, xml = d.xml, json = d.json, moves_ = d.moves;
          if (mode_ === 'sep') {
            const s = d.slots;
            if (Object.keys(s).length && !s.idle?.png) return msg.textContent = 'Falta la imagen de "Quieto (idle)".';
            if (Object.values(s).some(v => !v.png)) return msg.textContent = 'Hay un XML sin su PNG.';
            png = s.idle?.png || null;
            xml = s.idle?.xml || '';
            json = null;
            moves_ = {};
            for (const mv in s) moves_[mv] = { png: s[mv].png, xml: s[mv].xml || '', prefix: '' }
          }
          else if (!png !== !xml && xml) return msg.textContent = 'Falta la imagen: ' + (xml.match(/imagePath="([^"]+)"/)?.[1] || '.png o .astc');
          let cid = slug(d.id);
          if (!cid) return msg.textContent = 'Escribe el ID del personaje.';
          if (png && ['bf', 'dad', 'gf'].includes(cid)) cid += '-custom';
          const old = byId(kind);
          let n = 2;
          const root = cid;
          while (scene.list.some(q => q !== old && q.id === cid)) cid = root + '-' + n++;
          const
            e = {
              ...old,
              fmt,
              uid: kind,
              id: cid,
              name: d.name.trim() || cid,
              png,
              xml: png ? xml : '',
              json: png ? json : null,
              moves: png ? moves_ : {},
              split: mode_ === 'sep',
              flip: old.png ? old.flip : !!(png && json && ((old.tipo || old.kind) === 'bf' ? !json.flipX : json.flipX)),
              s: old.png ? old.s : png && json?.scale || 1            
};
          delete e.off;
          media.delete(kind);
          scene.list[scene.list.indexOf(old)] = e;
          scene.custom = true;
          await prepare(e);
          await saveScene();
          closeModal(true);
          if (done) return done();
          await openStage();
          pauseMenu();
        }, 'main');
        btn(box, 'Volver', exit)
      });
      modalEl.firstChild.scrollTop = top;
    };
  load();
  render()
}

function importImages(kind) {
  modal(kind === 'bg' ? 'Importar escena (fondo)' : 'Colocar objeto / decoración', (box, close) => {
    el(box, 'div', kind === 'bg'
      ? 'Puedes usar solo imagen (PNG, JPG o ASTC), o imagen + XML si el fondo está en atlas.'
      : 'Opciones: 1) Solo imagen (PNG/JPG/ASTC). 2) XML + PNG. 3) XML + ASTC. El XML es opcional si no es animado.');
    const
      files = picker(box, kind === 'bg'
        ? 'Fondo: .png / .jpg / .astc (+ .xml opcional)'
        : 'Objeto: .png / .jpg / .astc (+ .xml opcional si anima)');
    const nm = field(box, 'Nombre', ''), msg = el(box, 'div', '');
    const stageName = kind === 'bg' ? field(box, 'ID del escenario', scene.stageId) : null;
    const img = () => [...files.files].find(f => /\.(png|jpe?g|webp|astc)$/i.test(f.name));
    files.onchange = () => {
      const p = img();
      if (p) nm.value = base(p)    
};
    btn(box, 'Añadir', async () => {
      let p = img();
      const x = ext(files.files, 'xml');
      if (!p) return msg.textContent = 'Falta la imagen (.png, .jpg o .astc)' + (x ? ' de ' + x.name : '') + '.';
      msg.textContent = /astc$/i.test(p.name) ? 'Convirtiendo ASTC…' : 'Cargando…';
      if (/astc$/i.test(p.name)) try {
        p = await astcToPng(p)      
} catch (e) {
        return msg.textContent = e.message || 'No se pudo leer el ASTC.'      
}
      const uid = kind + Date.now(), name = nm.value.trim() || base(p);
      const
        e = {
          uid,
          kind,
          id: slug(name) || uid,
          name,
          x: 0,
          y: OY,
          s: 1,
          z: kind === 'bg' ? 0 : 150,
          flip: false,
          png: p,
          xml: x ? await x.text() : ''        
};
      await prepare(e);
      const m = media.get(uid);
      if (!m) return msg.textContent = 'No pude leer esa imagen.';
      if (kind === 'bg') {
        const s = Math.max(1600 / m.img.width, 720 / m.img.height);
        e.s = s;
        e.x = (1280 - m.img.width * s) / 2;
        e.y = OY + (720 - m.img.height * s) / 2;
        scene.list = scene.list.filter(q => q.kind !== 'bg');
        scene.stageId = slug(stageName.value) || 'mi-escenario'
      }
      else {
        const [w, h] = size(e);
        e.s = Math.min(1, 400 / Math.max(w, h));
        e.x = 640 - w * e.s / 2;
        e.y = OY + 360 - h * e.s / 2      
}
      scene.list.push(e);
      scene.custom = true;
      await saveScene();
      close();
      edit();
      sel = uid;
      bar()
    }, 'main');
    btn(box, 'Volver', pauseMenu)
  })
}

function importArrows(v) {
  const volver = typeof v === 'function' ? v : pauseMenu;
  modal('Importar flechas', box => {
    btn(box, '🎯 Ajustar tamaño y posición', ajustarFlechas);
    el(box, 'div', 'Lo que falte se queda con las flechas normales.');
    const nm = field(box, 'Nombre del estilo', scene.arrows?.id || 'mis-flechas');
    for (const [k, t] of [['note', 'Notas'], ['strum', 'Receptores'], ['hold', 'Notas largas']])
      vista(box, scene.arrows?.[k]?.png, t + (scene.arrows?.[k] ? ': las tuyas' : ': normales'));
    const
      modo = sel_(box, '¿Cómo vienen?', [['sep', 'Cada sección por separado'], ['una', 'Todas en una hoja (abajo rellenas lo que falte)']], 'sep');
    const slot = (p, t, acc) => {
      el(p, 'div', t);
      const i = el(p, 'input');
      i.type = 'file';
      i.accept = acc;
      if (/png/.test(acc)) {
        const m = el(p, 'div');
        i.onchange = async () => {
          m.textContent = '';
          const f = i.files[0];
          if (f) try { vista(m, await toPng(f), 'Vista previa') } catch (x) { m.textContent = x.message }
        }
      }
      return i    
};
    const
      img = (p, t) => slot(p, t + ': imagen .png o .astc', '.png,.astc,image/png,application/octet-stream'),
      par = (p, t) => [img(p, t), slot(p, t + ': archivo .xml', '.xml,text/xml')];
    const zona = el(box, 'div');
    zona.style.display = 'none';
    const T = par(zona, 'Hoja con todo');
    modo.onchange = () => zona.style.display = modo.value === 'una' ? 'contents' : 'none';
    const
      N = par(box, 'Notas que caen'),
      S = par(box, 'Receptores'),
      H = img(box, 'Notas largas (tira de 8 columnas)'),
      msg = el(box, 'div', '');
    const leer = async i => {
      const p = i.files[0];
      return p && /astc$/i.test(p.name) ? astcToPng(p) : p    
};
    btn(box, 'Guardar flechas', async () => {
      try {
        const A = { ...scene.arrows, id: slug(nm.value) || 'mis-flechas' };
        if (A.id === 'funkin') A.id = 'mis-flechas';
        let todo = null;
        if (modo.value === 'una' && (T[0].files[0] || T[1].files[0])) {
          if (!T[0].files[0] || !T[1].files[0]) return msg.textContent = 'La hoja necesita imagen y .xml.';
          todo = { png: await leer(T[0]), xml: await T[1].files[0].text() }
        }
        const deHoja = [];
        for (const [k, [a, b]] of [['note', N], ['strum', S]]) {
          if (a.files[0] || b.files[0]) {
            if (!a.files[0] || !b.files[0]) return msg.textContent = 'Falta la imagen o el .xml en ' + (k === 'note' ? 'Notas' : 'Receptores') + '.';
            A[k] = { png: await leer(a), xml: await b.files[0].text() }
          } else if (todo) {
            A[k] = todo;
            deHoja.push(k)          
}
        }
        if (H.files[0]) A.hold = { png: await leer(H), xml: '' }; else if (todo) {
          const t = await tiraHold(todo);
          if (t) A.hold = { png: t, xml: '' }        
}
        scene.arrows = A;
        await loadSkin();
        for (const k of deHoja) if (skin[k]?.d.every(q => k === 'note' ? !q : !q.Static)) delete A[k];
        await loadSkin();
        await saveScene();
        const
          faltan = [['note', 'notas'], ['strum', 'receptores'], ['hold', 'notas largas']].filter(q => !A[q[0]]).map(q => q[1]);
        if (faltan.length && todo) return msg.textContent = 'Guardado. No encontré: ' + faltan.join(', ') + '. Puedes cargarlas abajo y guardar otra vez.';
        volver()
      } catch (e) {
        msg.textContent = e.message      
}
    }, 'main');
    if (scene.arrows) btn(box, 'Quitar mis flechas', async () => {
      delete scene.arrows;
      await loadSkin();
      await saveScene();
      volver()
});
    btn(box, 'Volver', volver)
  })
}
/* arma la tira de notas largas a partir de una hoja con todo */
async function tiraHold({ png, xml }) {
  const
    im = await createImageBitmap(png),
    fr = parseAtlas(xml),
    busca = t => fr.find(f => new RegExp(t, 'i').test(f.name));
  const
    q = ['(purple|pruple)', 'blue', 'green', 'red'].flatMap(c => [busca(c + ' ?hold ?piece'), busca(c + ' ?(hold ?end|end ?hold)')]);
  if (q.some(f => !f)) return null;
  const w = Math.max(...q.map(f => f.w)), h = Math.max(...q.map(f => f.h)), c = document.createElement('canvas');
  c.width = w * 8;
  c.height = h;
  q.forEach((f, i) => c.getContext('2d').drawImage(im, f.x, f.y, f.w, f.h, i * w, 0, w, h));
  return cvBlob(c)
}

function importIcons() {
  modal('Iconos de la barra de vida', (box, close) => {
    el(box, 'div', 'Imagen .png. Si trae dos caras juntas (300×150), la segunda sale cuando va perdiendo.');
    for (const k of ['dad', 'bf']) {
      const e = ent(k), f = picker(box, (e.icon ? '✅ ' : '') + 'Icono de ' + LABEL[k] + ' (' + e.name + ')');
      f.multiple = false;
      f.onchange = async () => {
        if (!f.files[0]) return;
        try {
          e.icon = await toPng(f.files[0])        
} catch (x) {
          say(x.message);
          return        
}
        await prepare({ kind: k, icon: e.icon });
        await saveScene();
        importIcons()
      };
      if (e.icon) btn(box, 'Quitar icono de ' + LABEL[k], async () => {
        delete e.icon;
        await saveScene();
        importIcons()      
})
    }
    btn(box, '🎞 Icono de Freeplay animado (enemigo)', () => freeIconMenu('dad', importIcons));
    btn(box, '🔍 Tamaño en Freeplay (enemigo)', () => freeSize('dad', importIcons));
    btn(box, '✔ Listo', pauseMenu, 'main')
  })
}

async function astcToPng(file) {
  const
    b = new Uint8Array(await file.arrayBuffer()),
    n = i => b[i] | b[i + 1] << 8 | b[i + 2] << 16;
  if (b[0] !== 0x13 || b[1] !== 0xAB || b[2] !== 0xA1 || b[3] !== 0x5C) throw Error('Ese archivo no es un ASTC válido.');
  const w = n(7), h = n(10);
  const f = ['4x4', '5x4', '5x5', '6x5', '6x6', '8x5', '8x6', '8x8', '10x5', '10x6', '10x8', '10x10', '12x10', '12x12'].indexOf(b[4] + 'x' + b[5]);
  if (f < 0) throw Error('Bloque ASTC no soportado (' + b[4] + 'x' + b[5] + ').');
  /* Canvas nuevo cada vez: reutilizar uno con contexto perdido/2d fallaba en varios teléfonos */
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  let gl = null, ext = null;
  for (const tipo of ['webgl2', 'webgl', 'experimental-webgl']) {
    try {
      gl = c.getContext(tipo, { preserveDrawingBuffer: true, antialias: false });
      if (!gl) continue;
      ext = gl.getExtension('WEBGL_compressed_texture_astc');
      if (ext) break;
      gl = null;
    } catch (e) { gl = null; }
  }
  if (!gl || !ext) throw Error('Este teléfono no admite ASTC en el navegador. Usa PNG, o abre ModLab en Chrome/Firefox actualizado.');
  if (Math.max(w, h) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw Error('Ese ASTC es demasiado grande para este teléfono.');
  const pr = gl.createProgram();
  for (const [t, src] of [
    [gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x+1.,1.-p.y)*.5;gl_Position=vec4(p,0,1);}'],
    [gl.FRAGMENT_SHADER, 'precision highp float;uniform sampler2D s;varying vec2 u;void main(){vec4 c=texture2D(s,u);gl_FragColor=vec4(min(c.rgb,vec3(c.a)),c.a);}']]) {
    const sh = gl.createShader(t);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr);
  gl.useProgram(pr);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
    [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  /* COMPRESSED_RGBA_ASTC_4x4_KHR = 0x93B0 … */
  gl.compressedTexImage2D(gl.TEXTURE_2D, 0, 0x93B0 + f, w, h, 0, b.subarray(16));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, w, h);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const blob = await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('No pude convertir el ASTC a PNG.')), 'image/png'));
  try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { }
  return new File([blob], file.name.replace(/\.astc$/i, '.png'), { type: 'image/png' });
}
