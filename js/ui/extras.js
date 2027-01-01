/* Herramientas ordenadas: copiar/pegar secciones, práctica en bucle, línea de eventos y revisión antes de exportar */
(() => {
  const seg = t => +(t / 1000).toFixed(2), ms = i => Math.max(0, +i.value * 1000 || 0);
  const grupo = (box, titulo) => {
    el(box, 'b', titulo);
    return el(box, 'div', null, 'grid')  
};
  window.grupo = grupo;
  const
    tramo = (box, a, b) => {
      const i = inp_(box, 'Desde el segundo', 'number', a), j = inp_(box, 'Hasta el segundo', 'number', b);
      return [i, j]
    };

  /* ---------- barra principal limpia ---------- */
  const
    todos = [...document.querySelectorAll('button')],
    por = t => todos.find(b => b.textContent.startsWith(t));
  const metro = por('🥁'), python = por('🐍'), onda = por('〰');
  const guardados = el(document.body, 'div');
  guardados.hidden = true;
  const filaVieja = $('rec').parentElement;
  $('play').parentElement.append($('rec'));
  $('rec').textContent = '🎙 Chartear';
  for (const b of [$('week'), $('style'), $('evs'), $('auto'), $('del'), metro, python, onda]) if (b) guardados.append(b);
  filaVieja.remove();
  for (const id of ['play', 'test', 'rec']) $(id).style.flex = '1';
  const mas = btn($('play').parentElement, '🧰 Herramientas', () => herramientas());
  mas.style.flex = '1';

  window.herramientas = function() {
    if (testing) leave();
    stop();
    full('Herramientas', (box, close) => {
      box.classList.add('hm');
      const usar = (g, b, texto) => {
        if (b) btn(g, texto || b.textContent, () => {
          /* no vaciar la pila: Atrás vuelve a Herramientas */
          b.click();
        });
      };
      let g = grupo(box, 'Editar');
      btn(g, '📋 Copiar y pegar', copiarMenu);
      g = grupo(box, 'Practicar y revisar');
      btn(g, '🔁 Práctica en bucle', bucleMenu);
      btn(g, '✅ Revisar mod', () => revision());
      usar(g, python, '🐍 Revisar notas');
      g = grupo(box, 'Ayudas');
      for (const b of [metro, onda]) if (b) {
        const c = btn(g, b.textContent, () => {
          b.click();
          c.textContent = b.textContent        
})      
}
      g = grupo(box, 'Mod');
      usar(g, $('week'));
      btn(g, '⭐ Dificultades y estrellas', () => difsMenu(null, herramientas));
      usar(g, $('style'));
      btn(g, '📋 Menú principal del juego', () => typeof menuEditor === 'function' ? menuEditor(herramientas) : say('Carga menu-editor'));
      btn(g, '🧩 Mis scripts', () => scriptsMenu());
      usar(g, $('del'));
      g = grupo(box, 'Importar');
      btn(g, '📥 Chart, metadata o ZIP…', () => importarMenu());
      g = grupo(box, 'Exportar');
      btn(g, '✅ Revisar y exportar mod', () => revision(true));
      btn(g, '💾 Solo exportar', () => exportar());
      el(box, 'div', 'Importar: chart (flechas), metadata (BPM) o ZIP. Exportar: revisa avisos antes del ZIP.');
      btn(box, 'Cerrar', close, 'main');
    });
  }

  /* ---------- copiar y pegar secciones (con espejo) ---------- */
  let copia = null, marca = [0, 8];
  function copiarMenu() {
    full('Copiar y pegar', box => {
      const
        [a, b] = tramo(box, ...marca),
        quien = sel_(box, '¿Qué flechas?', [['2', 'Las dos partes'], ['0', 'Jugador'], ['1', 'Enemigo']], '2');
      const
        msg = el(box, 'div', copia ? `Copiado: ${copia.n.length} flechas (${seg(copia.largo)} s)` : 'Aún no has copiado nada.');
      btn(box, '📋 Copiar tramo', () => {
        const x = ms(a), y = ms(b);
        if (y <= x) return msg.textContent = 'El final debe ser mayor que el inicio.';
        const
          n = list().filter(o => o.t >= x - 1 && o.t < y - 1 && (quien.value === '2' || (o.d < 4 ? '0' : '1') === quien.value)).map(o => ({ ...o, t: o.t - x }));
        if (!n.length) return msg.textContent = 'Ese tramo no tiene flechas.';
        copia = { n, largo: y - x };
        marca = [+a.value, +b.value];
        copiarMenu()
      }, 'main');
      if (copia) {
        el(box, 'b', 'Pegar');
        const en = inp_(box, 'En el segundo', 'number', seg(cur > 0 ? cur : 0));
        const
          espejo = sel_(box, 'Espejo', [
            ['no', 'Sin espejo'],
            ['dir', 'Voltear izquierda ↔ derecha'],
            ['lado', 'Cambiar jugador ↔ enemigo'],
            ['ambos', 'Las dos cosas']], 'no');
        const modo = sel_(box, 'Si ya hay flechas ahí', [['1', 'Reemplazarlas'], ['0', 'Dejarlas']], '1');
        btn(box, '📌 Pegar', () => {
          const x = ms(en), m = espejo.value;
          snapshot();
          const L = list();
          const
            nuevas = copia.n.map(o => {
              let c = o.d % 4, l = o.d < 4 ? 0 : 4;
              if (m === 'dir' || m === 'ambos') c = 3 - c;
              if (m === 'lado' || m === 'ambos') l = 4 - l;
              const q = { ...o, t: +(o.t + x).toFixed(3), d: l + c };
              if (q.k && (l === 0 ? q.k.startsWith('canta-') : !q.k.startsWith('canta-'))) delete q.k;
              return q
            });
          if (modo.value === '1') {
            const lados = new Set(nuevas.map(o => o.d < 4));
            for (let i = L.length - 1; i >= 0; i--)if (L[i].t >= x - 1 && L[i].t < x + copia.largo - 1 && lados.has(L[i].d < 4)) L.splice(i, 1)
          }
          for (const q of nuevas) if (!L.some(o => o.d === q.d && Math.abs(o.t - q.t) < 30)) L.push(q);
          fit();
          save();
          cur = x;
          $('seek').value = cur;
          closeModal();
          say(`Pegado en ${seg(x)} s. Con ↩ Deshacer lo quitas.`)
        }, 'main')
      }
      btn(box, 'Volver', () => typeof modalAtras === 'function' ? modalAtras() : closeModal(true))
    })
  }

  /* ---------- práctica en bucle ---------- */
  let bucle = null;
  function bucleMenu() {
    full('Práctica en bucle', box => {
      const ini = seg(cur > 0 ? cur : 0), [a, b] = tramo(box, ini, Math.min(seg(len), ini + 8));
      const v = sel_(box, 'Velocidad', [['1', '100 %'], ['0.75', '75 %'], ['0.5', '50 %'], ['0.35', '35 %']], '0.75');
      el(box, 'div', 'Al bajar la velocidad el audio suena más grave. Sal con ✖ Salir.');
      const msg = el(box, 'div', '');
      btn(box, '▶ Practicar', () => {
        const x = ms(a), y = Math.min(ms(b), len - 50);
        if (y - x < 500) return msg.textContent = 'Elige un tramo de al menos medio segundo.';
        if (!list().some(o => o.t >= x && o.t < y)) return msg.textContent = 'Ese tramo no tiene flechas.';
        closeModal();
        stop();
        rate = +v.value;
        from = x;
        bucle = y;
        mode = 'v';
        testing = true;
        $('test').textContent = '✖ Salir';
        reset();
        start()
      }, 'main');
      btn(box, 'Volver', () => typeof modalAtras === 'function' ? modalAtras() : closeModal(true))
    })
  }
  (function vigilar() {
    bucle === null ? setTimeout(vigilar, 250) : requestAnimationFrame(vigilar);
    if (bucle === null) return;
    if (!testing || mode !== 'v') {
      bucle = null;
      rate = 1    
} else if (playing && cur >= bucle) {
      reset();
      start()    
}
  })();

  /* ---------- línea de tiempo de eventos ---------- */
  let ventana = 10, desde = null;
  function linea() {
    stop();
    if (desde === null) desde = Math.max(0, Math.floor(cur / 1000));
    full('Línea de eventos', box => {
      const
        total = Math.ceil(len / 1000),
        v = sel_(box, 'Segundos en pantalla', [[5, '5'], [10, '10'], [30, '30'], [60, '60']], ventana);
      const pos = el(box, 'input');
      pos.type = 'range';
      pos.min = 0;
      pos.max = total;
      pos.value = desde;
      pos.setAttribute('aria-label', 'Mover la línea');
      el(box, 'div', 'Arrastra un evento para cambiar su tiempo. Tócalo para editarlo.');
      const pista = el(box, 'div');
      pista.style.cssText = 'position:relative;height:55vh;border:1px solid var(--ac);border-radius:8px;overflow:hidden';
      const
        pintar = () => {
          pista.textContent = '';
          const alto = pista.clientHeight || 400, px = alto / (ventana * 1000), y0 = desde * 1000;
          for (let i = 0; i < ventana; i += ventana > 10 ? 5 : 1) {
            const r = el(pista, 'div', `${desde + i} s`);
            r.style.cssText = `position:absolute;left:0;right:0;top:${i * 1000 * px}px;border-top:1px solid #8886;font-size:12px;padding-left:4px`
          }
          const fin = [];
          for (const q of [...events].sort((a, b) => a.t - b.t)) {
            const y = (q.t - y0) * px;
            if (y < -1 || y > alto - 20) continue;
            let c = 0;
            while (fin[c] > y) c++;
            fin[c] = y + 46;
            const f = el(pista, 'button', evName(q));
            f.style.cssText = `position:absolute;top:${y}px;left:calc(44px + (100% - 48px) * ${(c % 3) / 3});width:calc((100% - 56px) / 3);height:44px;overflow:hidden;font-size:12px;padding:2px 4px;touch-action:none`;
            let d = null;
            f.onpointerdown = e => {
              f.setPointerCapture(e.pointerId);
              d = { y: e.clientY, t: q.t, movido: false }            
};
            f.onpointermove = e => {
              if (!d) return;
              const dy = e.clientY - d.y;
              if (Math.abs(dy) > 8) d.movido = true;
              if (!d.movido) return;
              const paso = 15000 / bpm();
              q.t = Math.max(0, Math.min(len, +(Math.round((d.t + dy / px) / paso) * paso).toFixed(3)));
              f.style.top = (q.t - y0) * px + 'px';
              f.textContent = seg(q.t) + ' s'
            };
            f.onpointercancel = () => {
              if (d) q.t = d.t;
              d = null;
              pintar()            
};
            f.onpointerup = () => {
              if (!d) return;
              const m = d.movido;
              d = null;
              if (!m) return eventEdit(q);
              events.sort((a, b) => a.t - b.t);
              save();
              pintar()
            }
          }
        };
      v.onchange = () => {
        ventana = +v.value;
        pintar()      
};
      pos.oninput = () => {
        desde = +pos.value;
        pintar()      
};
      btn(box, '➕ Nuevo evento aquí', () => {
        evT = desde * 1000;
        eventList()      
});
      btn(box, 'Volver', () => typeof modalAtras === 'function' ? modalAtras() : closeModal(true));
      requestAnimationFrame(pintar)
    })
  }

  /* ---------- revisión antes de exportar ---------- */
  const exportar = saveZip;
  async function revision(seguir) {
    stop();
    save();
    const faltan = [];
    for (const c of mod.songs) {
      const
        actual = c.id === mod.cur,
        d = actual ? { notes } : await dbGet('song-' + c.id),
        sc_ = actual ? scene : await dbGet('scene-' + c.id) || scene;
      const pon = t => faltan.push(`${c.name}: ${t}`), flechas = DIFS.flatMap(k => d?.notes?.[k] || []);
      if (!flechas.length) pon('no tiene flechas, no se incluirá.');
      for (const k in TRACK) {
        const q = await dbGet(`aud-${c.id}-${k}`);
        if (q && !/\.ogg$/i.test(q.name)) pon(`${TRACK[k]} no es .ogg, no se incluirá.`); else if (!q && k === 'inst') pon('falta el instrumental.')
      }
      for (const e of sc_.list.filter(isChar)) {
        const n = e.kind === 'extra' ? e.name : LABEL[e.kind];
        if (!e.png) pon(`${n} no tiene imagen importada (ID "${e.id}": solo sale si ya existe en el juego).`);
        else if (!e.icon && (e.kind === 'bf' || e.kind === 'dad')) pon(`falta el icono de ${n}.`)
      }
      if (flechas.some(o => o.k?.startsWith('canta-') && !sc_.list.some(e => 'canta-' + e.id === o.k))) pon('hay flechas de un personaje extra que ya no existe.')
    }
    full('Revisión del mod', (box, close) => {
      el(box, 'b', faltan.length ? `Hay ${faltan.length} aviso(s):` : '✅ Todo listo.');
      for (const t of faltan) el(box, 'div', '⚠ ' + t);
      if (seguir) btn(box, faltan.length ? 'Exportar de todos modos' : '💾 Exportar', () => {
        close();
        exportar()      
}, 'main');
      btn(box, 'Volver', close)
    })
  }
  saveZip = async () => mod.folder ? revision(true) : exportar();
})();
