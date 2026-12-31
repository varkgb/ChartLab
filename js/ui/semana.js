/* ---------- editor de semana: vista igual al menú de historia del juego ---------- */
let selS = 'bg';
const ROSA = '#e55777';
/* cuadros de una imagen del menú (personaje, decoración) */
function animDe(m, img) {
  const fr = m.xml ? parseAtlas(m.xml) : [];
  if (!fr.length) return { l: [whole(img, 'idle0000')], prefix: 'idle', fps: 24 };
  const { prefix } = menuFrame(m, img);
  return { l: fr.filter(f => baseName(f) === prefix), prefix, fps: m.fps || 24 }
}
function pintarCuadro(x, img, f, px, py, k, flip) {
  x.save();
  x.translate(px, py);
  x.scale(k, k);
  if (flip) {
    x.translate(f.fw, 0);
    x.scale(-1, 1)  
}
  x.translate(-f.fx, -f.fy);
  if (f.rot) {
    x.translate(0, f.w);
    x.rotate(-Math.PI / 2)  
}
  x.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  x.restore()
}
/* GIF, PNG, JPG o ASTC -> {png,xml,fps} */
async function imagenMenu(f) {
  if (/\.gif$/i.test(f.name)) {
    const g = await gifCuadros(f);
    return { ...await hojaDe({ idle: g.cuadros }, 0), fps: g.fps }  
}
  return { png: await asImage(f), xml: '' }
}
/* ancho real de la pantalla del juego: 1600 en teléfonos alargados, 1280 en PC (el alto siempre es 720) */
const anchoJuego = w => w.ancho || 1600, borde = W => W > 1280 ? 76 : 10;
/* lugar fijo de cada personaje: centrado en su puesto y apoyado abajo */
const sitio = (W, i, fw, fh, k) => [W * (.206 + .294 * i) - fw * k / 2, 400 - fh * k];
async function fondoPng(w) {
  const c = lienzo(anchoJuego(w), 400), x = c.getContext('2d'), img = await createImageBitmap(w.bg.png);
  x.fillStyle = w.color;
  x.fillRect(0, 0, c.width, 400);
  x.drawImage(img, w.bg.x, w.bg.y, img.width * w.bg.s, img.height * w.bg.s);
  return cvBlob(c)
}

function weekMenu() {
  const w = mod.week;
  w.menu = w.menu || [null, null, null];
  w.deco = w.deco || [];
  const top = modalEl?.firstChild.querySelector('.sem') ? modalEl.firstChild.scrollTop : 0;
  full('Mi semana', (box, close) => {
    const W = anchoJuego(w), m_ = borde(W), cn = el(box, 'canvas', null, 'sem'), x = cn.getContext('2d');
    cn.width = W;
    cn.height = 720;
    cn.style.aspectRatio = W + '/720';
    cn.style.width = `min(100%,${Math.round(W / 720 * 70)}vh)`;
    el(box, 'small', 'Toca cualquier parte para cambiarla. Arrastra tus imágenes con un dedo; con dos dedos las agrandas.');
    const msg = el(box, 'div', '');
    msg.setAttribute('role', 'alert');
    const
      imgs = new Map(),
      bmp = async b => {
        if (!imgs.has(b)) imgs.set(b, await createImageBitmap(b));
        return imgs.get(b)      
};
    let titulo = null, listo = false, cajas = {};
    const t0 = performance.now();
    (async () => {
      for (const m of [...w.menu, ...w.deco, w.bg]) if (m) await bmp(m.png);
      titulo = await createImageBitmap(w.title || new Blob([await titlePng(w.titleText || w.name)], { type: 'image/png' }));
      listo = true
    })().catch(() => msg.textContent = 'No pude mostrar alguna imagen.');
    const
      anims = new Map(),
      an = m => {
        if (!anims.has(m)) anims.set(m, animDe(m, imgs.get(m.png)));
        return anims.get(m)      
};
    const
      marco = (r, c) => {
        x.strokeStyle = c;
        x.lineWidth = 5;
        x.setLineDash([16, 10]);
        x.strokeRect(...r);
        x.setLineDash([])      
};
    const
      pintar = () => {
        if (!cn.isConnected) return;
        requestAnimationFrame(pintar);
        if (!listo) return;
        const seg = (performance.now() - t0) / 1000;
        x.fillStyle = '#000';
        x.fillRect(0, 0, W, 720);
        x.fillStyle = w.color;
        x.fillRect(0, 56, W, 400);
        if (w.bg && imgs.get(w.bg.png)) {
          const i = imgs.get(w.bg.png);
          x.save();
          x.beginPath();
          x.rect(0, 56, W, 400);
          x.clip();
          x.drawImage(i, w.bg.x, 56 + w.bg.y, i.width * w.bg.s, i.height * w.bg.s);
          x.restore()
        }
        x.textBaseline = 'top';
        x.font = '32px "VCR OSD Mono",monospace';
        x.textAlign = 'left';
        x.fillStyle = '#fff';
        x.fillText('LEVEL SCORE: 0', m_, 12);
        x.textAlign = 'right';
        x.globalAlpha = .7;
        x.fillText(w.name.toUpperCase(), W - m_, 12, 600);
        x.globalAlpha = 1;
        const flecha = W > 1280 ? W - 482 : W - 410, fin = flecha + 417;
        cajas = {
          name: [W / 2, 0, W / 2, 56],
          bg: [0, 56, W, 400],
          title: [W / 2 - Math.max(400, titulo.width) / 2, 462, Math.max(400, titulo.width), 120],
          tracks: [W * .17 - 160, 485, 320, 235],
          dif: [flecha, 475, 417, 95]        
};
        /* si "solo fondo" está activo no se dibujan ni se exportan los personajes */
        if (!w.solo) {
          w.menu.forEach((m, i) => {
            const im = m && imgs.get(m.png);
            if (m && im) {
              try {
                const a = an(m);
                const frames = a?.l?.length ? a.l : [{ x: 0, y: 0, w: im.width, h: im.height, fw: im.width, fh: im.height, fx: 0, fy: 0, rot: false }];
                const f0 = frames[0];
                const f = frames[Math.floor(seg * (a.fps || 24)) % frames.length] || f0;
                const k = Math.min(1, 320 / Math.max(1, f0.fh || f0.h || 320));
                const [px, py] = sitio(W, i, f0.fw || f0.w || 300, f0.fh || f0.h || 320, k);
                pintarCuadro(x, im, f, px, py, k);
                cajas['char' + i] = [px, py, (f0.fw || f0.w || 300) * k, (f0.fh || f0.h || 320) * k];
              } catch (err) {
                const [px, py] = sitio(W, i, 300, 320, 1);
                cajas['char' + i] = [px, py, 300, 320];
                try { x.drawImage(im, px, py, 300, 320); } catch (e2) {}
              }
            } else {
              const [px, py] = sitio(W, i, 300, 320, 1);
              cajas['char' + i] = [px, py, 300, 320];
              marco(cajas['char' + i], '#0005');
              x.textAlign = 'center';
              x.fillStyle = '#0008';
              x.fillText('+ ' + ['Enemigo', 'Jugador', 'GF'][i], px + 150, py + 140);
            }
          });
        }
        x.drawImage(titulo, W / 2 - titulo.width / 2, 480);
        /* semanas de abajo, en gris, como en el juego */
        x.textAlign = 'center';
        x.font = 'bold 84px Impact,system-ui';
        x.lineWidth = 9;
        x.strokeStyle = '#888';
        x.fillStyle = '#000';
        for (const [t, y] of [['WEEK 1', 598], ['WEEK 2', 712]]) {
          x.strokeText(t, W / 2, y);
          x.fillText(t, W / 2, y)        
}
        x.font = '32px "VCR OSD Mono",monospace';
        x.fillStyle = ROSA;
        x.fillText('TRACKS', W * .17, 502);
        mod.songs.slice(0, 4).forEach((q, i) => x.fillText(q.name, W * .17, 560 + i * 38, 320));
        x.lineJoin = 'round';
        x.lineWidth = 8;
        x.strokeStyle = '#0ff';
        x.fillStyle = '#000';
        for (const [a, b] of [[flecha, flecha + 40], [fin, fin - 40]]) {
          x.beginPath();
          x.moveTo(a, 522);
          x.lineTo(b, 486);
          x.lineTo(b, 558);
          x.closePath();
          x.fill();
          x.stroke()        
}
        x.font = '68px Impact,system-ui';
        x.strokeStyle = '#ff2';
        x.lineWidth = 7;
        x.strokeText('NORMAL', flecha + 208, 488, 300);
        x.fillText('NORMAL', flecha + 208, 488, 300);
        w.deco.forEach((m, i) => {
          const im = imgs.get(m.png);
          if (!im) return;
          const a = an(m), f = a.l[Math.floor(seg * a.fps) % a.l.length];
          pintarCuadro(x, im, f, m.x, m.y, m.s, m.flip);
          cajas['deco' + i] = [m.x, m.y, a.l[0].fw * m.s, a.l[0].fh * m.s]
        });
        if (cajas[selS]) marco(cajas[selS], '#fff')
      };
    pintar();

    const ir = s => {
      selS = s;
      weekMenu()    
};
    /* objeto que se arrastra y agranda */
    const movible = () => selS.startsWith('deco') ? w.deco[+selS.slice(4)] : selS === 'bg' ? w.bg : null;
    const
      punto = ev => {
        const r = cn.getBoundingClientRect();
        return [(ev.clientX - r.left) * W / r.width, (ev.clientY - r.top) * 720 / r.height]
      };
    const dentro = ([px, py], r) => r && px >= r[0] && px <= r[0] + r[2] && py >= r[1] && py <= r[1] + r[3];
    const dedos = new Map();
    let gesto = null, movio = false, tocado = null, antes = selS;
    const
      agrandar = (m, f, cx, cy) => {
        const s = Math.max(.02, Math.min(20, m.s * f)), k = s / m.s;
        m.x = cx - (cx - m.x) * k;
        m.y = cy - (cy - m.y) * k;
        m.s = s      
};
    const
      centro = () => {
        const i = imgs.get(movible()?.png), r = cajas[selS];
        return selS === 'bg' && i ? [w.bg.x + i.width * w.bg.s / 2, w.bg.y + i.height * w.bg.s / 2] : r ? [r[0] + r[2] / 2, r[1] + r[3] / 2] : [W / 2, 360]
      };
    cn.onpointerdown = ev => {
      ev.preventDefault();
      cn.setPointerCapture(ev.pointerId);
      const p = punto(ev);
      dedos.set(ev.pointerId, p);
      if (dedos.size === 1) {
        antes = selS;
        movio = false;
        let hit = null;
        for (let i = w.deco.length - 1; i >= 0; i--)if (dentro(p, cajas['deco' + i])) {
          hit = 'deco' + i;
          break        
}
        if (!hit) hit = ['name', 'title', 'tracks', 'dif', 'char0', 'char1', 'char2', 'bg'].find(k => dentro(p, cajas[k])) || null;
        tocado = hit;
        if (hit) selS = hit;
        /* la imagen de fondo se arrastra aunque haya un personaje encima */
        if ((hit?.startsWith('char')) && antes === 'bg' && w.bg) selS = 'bg'
      }
      gesto = dedos.size === 2 ? Math.hypot(...[...dedos.values()].reduce((a, b) => [a[0] - b[0], a[1] - b[1]])) : null
    };
    cn.onpointermove = ev => {
      if (!dedos.has(ev.pointerId)) return;
      const a = dedos.get(ev.pointerId), b = punto(ev), m = movible();
      if (!movio && Math.hypot(b[0] - a[0], b[1] - a[1]) < 8 && dedos.size < 2) return;
      movio = true;
      dedos.set(ev.pointerId, b);
      if (!m) return;
      if (dedos.size === 1) {
        m.x += b[0] - a[0];
        m.y += b[1] - a[1]      
} else if (dedos.size === 2) {
        const d = Math.hypot(...[...dedos.values()].reduce((p, q) => [p[0] - q[0], p[1] - q[1]]));
        if (gesto) agrandar(m, d / gesto, ...centro());
        gesto = d
      }
    };
    cn.onpointerup = cn.onpointercancel = ev => {
      dedos.delete(ev.pointerId);
      gesto = null;
      if (dedos.size) return;
      if (movio && movible()) {
        save();
        if (selS !== antes) weekMenu()      
} else {
        if (tocado) selS = tocado;
        if (selS !== antes) weekMenu()      
}
    };

    /* ---------- agregar y elegir ---------- */
    const
      archivo = (padre, texto, fn, accept) => {
        el(padre, 'div', texto);
        const i = el(padre, 'input');
        i.type = 'file';
        if (accept) i.accept = accept;
        i.onchange = async () => {
          const f = i.files[0];
          if (!f) return;
          msg.textContent = 'Cargando…';
          try {
            await fn(f);
            save();
            weekMenu()          
} catch (e) {
            msg.textContent = e.message || 'No pude leer ese archivo.'          
}
        }
      };
    archivo(box, '➕ Agregar una imagen (PNG, JPG, GIF o ASTC)', async f => {
      const
        m = await imagenMenu(f),
        i = await createImageBitmap(m.png),
        a = animDe(m, i),
        k = Math.min(1, 250 / Math.max(a.l[0].fw, a.l[0].fh));
      w.deco.push({ ...m, s: k, x: W / 2 - a.l[0].fw * k / 2, y: 256 - a.l[0].fh * k / 2, flip: false });
      selS = 'deco' + (w.deco.length - 1)
    });
    const
      opciones = [
        ['bg', 'Fondo y color'],
        ['char0', 'Enemigo'],
        ['char1', 'Jugador'],
        ['char2', 'GF'],
        ['title', 'Título'],
        ['name', 'Nombre semana'],
        ['tracks', 'Canciones'],
        ['dif', 'Dificultades'],
        ...w.deco.map((_, i) => ['deco' + i, 'Decoración ' + (i + 1)])];
    el(box, 'small', 'Toca la vista para elegir qué editar. Orden: fondo/color → personajes → título → nombre → canciones.');
    const chips = el(box, 'div', null, 'chips');
    for (const [k, t] of opciones) btn(chips, t, () => ir(k), k === selS ? 'main' : '');
    if (!opciones.some(o => o[0] === selS)) selS = 'bg';
    const ficha = el(box, 'div', null, 'mod');
    el(ficha, 'h4', opciones.find(o => o[0] === selS)[1]);
    const
      tamano = m => {
        const g = el(ficha, 'div', null, 'grid'), z = f => () => {
          agrandar(m, f, ...centro());
          save()        
};
        btn(g, '➖ Achicar', z(1 / 1.1));
        btn(g, '➕ Agrandar', z(1.1));
        for (const [t, dx, dy] of [['⬅', -10, 0], ['➡', 10, 0], ['⬆', 0, -10], ['⬇', 0, 10]]) btn(g, t, () => {
          m.x += dx;
          m.y += dy;
          save()        
});
        return g
      };
    if (selS === 'name') {
      el(ficha, 'small', 'Texto que aparece arriba a la derecha en el menú de historia del juego.');
      const n = field(ficha, 'Nombre de la semana', w.name);
      n.onchange = () => {
        w.name = n.value;
        save();
        weekMenu();
      };
    }
    else if (selS === 'bg') {
      el(ficha, 'small', 'Color de la franja central y, si quieres, una imagen encima. La vista de arriba es como se ve en el juego.');
      el(ficha, 'div', 'Color de la franja');
      const col = el(ficha, 'input');
      col.type = 'color';
      col.value = w.color || '#F9CF51';
      col.oninput = () => { w.color = col.value; };
      col.onchange = () => { save(); };
      archivo(ficha, `Imagen de fondo (franja ${W}×400)`, async f => {
        const q = await asImage(f), i = await createImageBitmap(q), s = Math.max(W / i.width, 400 / i.height);
        w.bg = { png: q, s, x: (W - i.width * s) / 2, y: (400 - i.height * s) / 2 };
        save();
        weekMenu();
      });
      if (w.bg) {
        tamano(w.bg);
        btn(ficha, 'Quitar imagen de fondo', () => {
          delete w.bg;
          save();
          weekMenu();
        });
      }
    }
    else if (selS.startsWith('char')) {
      const i = +selS.slice(4), m = w.menu[i];
      const quien = ['Enemigo (izquierda)', 'Jugador (centro)', 'GF (derecha)'][i];
      el(ficha, 'small', quien + '. El lugar es fijo, igual que en el menú de historia del juego.');
      archivo(ficha, (m ? '✅ ' : '') + 'Imagen (.png, .astc o .gif)', async f => {
        w.menu[i] = /\.gif$/i.test(f.name) ? await imagenMenu(f) : { ...(m || {}), png: await asImage(f) };
        save();
        weekMenu();
      });
      if (m) {
        archivo(ficha, (m.xml ? '✅ ' : '') + 'XML (solo si es animado)', async f => {
          w.menu[i] = { ...w.menu[i], xml: await f.text(), fps: 24 };
          save();
          weekMenu();
        });
        btn(ficha, 'Quitar imagen', () => {
          w.menu[i] = null;
          save();
          weekMenu();
        });
      }
    }
    else if (selS === 'title') {
      el(ficha, 'small', 'El título grande que sale debajo de los personajes (como WEEK 1 en el juego). Puedes usar texto o una imagen.');
      const n = field(ficha, 'Texto del título', w.titleText ?? w.name);
      n.onchange = () => {
        w.titleText = n.value;
        w.title = null;
        save();
        weekMenu();
      };
      archivo(ficha, 'O una imagen con las letras', async f => {
        w.title = await asImage(f);
        save();
        weekMenu();
      });
      if (w.title) btn(ficha, 'Quitar imagen (usar el texto)', () => {
        w.title = null;
        save();
        weekMenu();
      });
    }
    else if (selS === 'tracks') {
      el(ficha, 'small', 'Las canciones se gestionan también desde el botón ➕ Canción de la pantalla principal.');
      mod.songs.forEach((q, i) => {
        const n = field(ficha, `Canción ${i + 1}${q.id === mod.cur ? ' (abierta)' : ''}`, q.name);
        n.onchange = async () => {
          const v = n.value.trim();
          if (!slug(v) || mod.songs.some(o => o !== q && slug(o.name) === slug(v))) {
            n.value = q.name;
            return msg.textContent = 'Ese nombre está vacío o repetido.';
          }
          q.name = v;
          if (q.id === mod.cur) $('name').value = v;
          else {
            const d = await dbGet('song-' + q.id);
            if (d) await dbPut('song-' + q.id, { ...d, name: v });
          }
          save();
          refresh();
          weekMenu();
        };
        const r = el(ficha, 'div', null, 'grid');
        btn(r, '✏️ Abrir', async () => {
          close();
          await openSong(q.id);
        });
        if (i) btn(r, '⬆', () => {
          mod.songs.splice(i - 1, 0, ...mod.songs.splice(i, 1));
          save();
          refresh();
          weekMenu();
        });
        if (i < mod.songs.length - 1) btn(r, '⬇', () => {
          mod.songs.splice(i + 1, 0, ...mod.songs.splice(i, 1));
          save();
          refresh();
          weekMenu();
        });
        if (mod.songs.length > 1) btn(r, '🗑 Borrar', () => modal('¿Borrar ' + q.name + '?', b2 => {
          el(b2, 'div', 'Se borran sus notas, audios y escena. Las demás canciones no se tocan.');
          btn(b2, 'Sí, borrar', async () => {
            const resto = mod.songs.filter(o => o !== q);
            if (q.id === mod.cur) await openSong(resto[0].id);
            mod.songs = resto;
            await borrarCancionDB(q.id);
            save();
            refresh();
            weekMenu();
          }, 'main');
          btn(b2, 'No', weekMenu);
        }));
      });
      const nw = field(ficha, 'Nueva canción', '');
      btn(ficha, '➕ Añadir canción', async () => {
        const name = nw.value.trim();
        if (!slug(name) || mod.songs.some(q => slug(q.name) === slug(name))) return msg.textContent = 'Escribe un nombre que no esté repetido.';
        const id = 'c' + Date.now();
        await dbPut('song-' + id, {
          name,
          bpm: $('bpm').value,
          notes: vacias(),
          events: [],
          speeds: { ...speeds },
          dif: 'normal'
        });
        mod.songs.push({ id, name });
        save();
        close();
        await openSong(id);
        say('Canción nueva: carga su música.');
      });
      btn(ficha, '📋 Gestionar canciones…', () => {
        close();
        cancionesMenu(() => weekMenu());
      }, 'main');
      fileIn(box, '📦 Importar un mod (.zip)', importarMod);
    }
    else if (selS === 'dif') {
      el(ficha, 'div', 'Elige qué dificultades tiene cada canción, sus estrellas y si es Pico Mix.');
      btn(ficha, '⭐ Dificultades y estrellas', () => difsMenu(null, weekMenu), 'main')
    }
    else {
      const i = +selS.slice(4), m = w.deco[i], g = tamano(m);
      btn(g, '↔ Voltear', () => {
        m.flip = !m.flip;
        save()      
});
      btn(g, '🔼 Adelante', () => {
        if (i < w.deco.length - 1) {
          [w.deco[i], w.deco[i + 1]] = [w.deco[i + 1], m];
          selS = 'deco' + (i + 1);
          save();
          weekMenu()        
}      
});
      btn(g, '🔽 Atrás', () => {
        if (i) {
          [w.deco[i], w.deco[i - 1]] = [w.deco[i - 1], m];
          selS = 'deco' + (i - 1);
          save();
          weekMenu()        
}      
});
      btn(g, '🗑 Quitar', () => {
        w.deco.splice(i, 1);
        selS = 'bg';
        save();
        weekMenu()      
})
    }
    const
      pan = sel_(box, 'Pantalla donde se jugará', [['1600', 'Teléfono alargado (como tu captura)'], ['1280', 'PC o pantalla 16:9']], String(W));
    pan.onchange = () => {
      const d = (+pan.value - W) / 2;
      for (const m of w.deco) m.x += d;
      if (w.bg) {
        w.bg.x += d      
}
      w.ancho = +pan.value;
      save();
      weekMenu()
    };
    btn(box, '🔄 Ver en grande (horizontal)', async () => {
      try {
        await document.documentElement.requestFullscreen();
        await screen.orientation.lock('landscape')      
} catch (e) {
        msg.textContent = 'Gira el teléfono para verlo más grande.'      
}
    });
    btn(box, '✔ Listo', () => {
      try {
        screen.orientation.unlock()      
} catch (e) { }
      close()    
}, 'main')
  });
  modalEl.firstChild.scrollTop = top
}

/* imágenes del menú para el mod. El juego suma un cuarto del ancho de pantalla por cada objeto y escala desde el centro: se compensa */
async function menuProps(add, wid) {
  const out = [], w = mod.week;
  const
    poner = async (m, id, X, Y, k, flip, fija) => {
      const
        img = await createImageBitmap(m.png),
        a = animDe(m, img),
        f = a.l[0],
        path = 'storymenu/props/' + id,
        quieta = !fija && !m.xml;
      add(`images/${path}.png`, await pngBytes(m.png));
      if (!quieta) add(`images/${path}.xml`, enc((m.xml || `<?xml version="1.0" encoding="utf-8"?>\n<TextureAtlas imagePath="sheet.png"><SubTexture name="idle0000" x="0" y="0" width="${img.width}" height="${img.height}"/></TextureAtlas>`).replace(/imagePath="[^"]*"/, `imagePath="${id}.png"`)));
      const
        s = k ?? Math.min(1, 320 / f.fh),
        p = {
          assetPath: path,
          scale: +s.toFixed(4),
          offsets: [Math.round(X - anchoJuego(w) / 4 * out.length - f.fw * (1 - s) / 2), Math.round(Y - f.fh * (1 - s) / 2)],
          flipX: !!flip,
          danceEvery: fija ? 1 : 0,
          /* idle siempre en loop para que no desaparezcan / se queden en un frame en el story menu del juego */
          animations: quieta ? [] : [{ name: 'idle', prefix: a.prefix, frameRate: a.fps || 24, looped: true }]        
};
      if (!quieta) p.startingAnimation = 'idle';
      out.push(p)
    };
  for (let i = 0; i < 3; i++) {
    const m = w.menu?.[i];
    if (!m) continue;
    const
      { l: [f] } = animDe(m, await createImageBitmap(m.png)),
      k = Math.min(1, 320 / f.fh),
      [X, Y] = sitio(anchoJuego(w), i, f.fw, f.fh, k);
    await poner(m, wid + '-' + i, X, Y, k, false, true)
  }
  for (const [i, m] of (w.deco || []).entries()) await poner(m, wid + '-deco' + i, m.x, m.y, m.s, m.flip, false);
  return out
}
