/* T27/T28: menús, editor, escena, ventanas, avisos, eventos y tutorial */
(() => {
  const $ = i => document.getElementById(i), msg = $('msg');
  const caja = document.createElement('div');
  caja.setAttribute('role', 'status');
  caja.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(8px + env(safe-area-inset-top,0px));z-index:99999;padding:12px;border-radius:10px;background:#241640;color:#fff;border:1px solid #7b2ff7;text-align:center;pointer-events:none;display:none';
  let t;
  new MutationObserver(() => {
    const abierta = [...document.querySelectorAll('dialog[open], .modal'), ...[...document.body.children].filter(n => n.style.zIndex === '50')].some(n => n.offsetHeight);
    if (/^Aciertos/.test(msg.textContent) || !abierta && !msg.textContent.startsWith('⚠')) return void (caja.style.display = 'none');
    const d = [...document.querySelectorAll('dialog[open]')].pop();
    (d || document.fullscreenElement || document.body).append(caja);
    caja.textContent = msg.textContent;
    caja.style.display = 'block';
    clearTimeout(t);
    t = setTimeout(() => caja.style.display = 'none', 3500);
  }).observe(msg, { childList: true, characterData: true, subtree: true });
  const fallo = e => { msg.textContent = '⚠ Error: ' + (e?.message || e); };
  addEventListener('error', e => fallo(e.error || e.message));
  addEventListener('unhandledrejection', e => fallo(e.reason));

  const nodo = el => el && [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
  const id = i => () => nodo($(i));
  const opc = (s, n) => () => nodo($(s)?.options?.[n]);

  /* textos fijos del editor (español original → en / pt) */
  const L = [
    [id('mod'), '📁 My mods', '📁 Meus mods'],
    [id('week'), '🗓 Week', '🗓 Semana'],
    [id('chars'), '🧍 Characters', '🧍 Personagens'],
    [id('style'), '🎨 Style', '🎨 Estilo'],
    [id('zip'), '💾 Save ZIP', '💾 Salvar ZIP'],
    [id('nueva'), '➕ Song', '➕ Música'],
    [() => nodo($('song')?.parentNode), 'Song', 'Música'],
    [() => nodo($('open')?.parentNode), '📂 Open chart', '📂 Abrir chart'],
    [() => nodo(document.querySelector('.aj summary')), '⚙ BPM, speed and notes', '⚙ BPM, velocidade e notas'],
    [id('detbpm'), '🔎 Detect BPM', '🔎 Detectar BPM'],
    [id('lat'), '⏱ Audio offset', '⏱ Ajuste de áudio'],
    [id('evs'), '✨ Events', '✨ Eventos'],
    [id('auto'), '🤖 Auto chart', '🤖 Auto chart'],
    [id('del'), '🗑 Remove chart', '🗑 Apagar chart'],
    [id('undo'), '↩ Undo', '↩ Desfazer'],
    [id('test'), '🎮 Test', '🎮 Testar'],
    [id('play'), '▶ Play', '▶ Tocar'],
    [id('rec'), '🎙 Chart', '🎙 Chartar'],
    [() => nodo($('lm')?.previousElementSibling), 'Last note length', 'Duração da última nota'],
    [opc('hold', 0), 'Normal note', 'Nota normal'],
    ...[2, 4, 8, 16].map((x, n) => [opc('hold', n + 1), 'Hold x' + x, 'Longa x' + x]),
    [opc('ntype', 0), 'Type: normal', 'Tipo: normal'],
    [opc('ntype', 2), 'Hurt', 'Dano'],
    [() => nodo(document.querySelector('#herr summary')), '📁 Mod', '📁 Mod'],
    [() => document.querySelector('#dock button.atrasH'), '← Back', '← Voltar']
  ].map(([f, en, pt]) => {
    try {
      const n = f();
      return n && { n, es: n.textContent, en, pt };
    } catch (e) {
      return null;
    }
  }).filter(Boolean);

  /* diccionario para textos dinámicos (ventanas, avisos, tutorial, hub) */
  const DIC = {
    es: {},
    en: {
      'Herramientas': 'Tools',
      'Mecánicas': 'Mechanics',
      'Mis scripts': 'My scripts',
      'Plantillas': 'Templates',
      'Tutorial': 'Tutorial',
      'Eventos de la canción': 'Song events',
      'Agregar evento': 'Add event',
      'Cómo funciona': 'How it works',
      'Revisión del mod': 'Mod review',
      'Exportar': 'Export',
      'Exportar de todos modos': 'Export anyway',
      'Volver': 'Back',
      'Cerrar': 'Close',
      'Listo': 'Done',
      '✔ Listo': '✔ Done',
      'Cancelar': 'Cancel',
      'Salir': 'Exit',
      'Entendido': 'Got it',
      'Atacar y esquivar': 'Attack and dodge',
      'Quitar vida': 'Drain health',
      'Notas especiales': 'Special notes',
      'Animación de muerte': 'Death animation',
      'Interruptores': 'Switches',
      'Importar y exportar': 'Import and export',
      'Revisar y exportar mod': 'Review and export mod',
      'Solo exportar (sin revisar otra vez)': 'Export only (skip review)',
      'Guardando…': 'Saving…',
      'Siguiente →': 'Next →',
      '← Anterior': '← Previous',
      'Saltar tutorial': 'Skip tutorial',
      '✔ Terminar': '✔ Finish',
      'Incluir al exportar': 'Include on export',
      'No se exportará': 'Will not export',
      'Valores originales': 'Original values',
      'Quitar script': 'Remove script',
      'Importar script (.hxc)': 'Import script (.hxc)',
      'Aún no hay scripts. Importa un .hxc para empezar.': 'No scripts yet. Import a .hxc to start.',
      'Ojo: este navegador no deja guardar. Exporta tu chart antes de salir.': 'This browser cannot save. Export your chart before leaving.',
      'Sin espacio para guardar. Exporta el ZIP y libera memoria del navegador.': 'Out of storage. Export the ZIP and free browser storage.',
      'Memoria llena en el navegador. Exporta el mod o borra datos antiguos.': 'Browser storage full. Export the mod or clear old data.'
    },
    pt: {
      'Herramientas': 'Ferramentas',
      'Mecánicas': 'Mecânicas',
      'Mis scripts': 'Meus scripts',
      'Plantillas': 'Modelos',
      'Tutorial': 'Tutorial',
      'Eventos de la canción': 'Eventos da música',
      'Agregar evento': 'Adicionar evento',
      'Cómo funciona': 'Como funciona',
      'Revisión del mod': 'Revisão do mod',
      'Exportar': 'Exportar',
      'Exportar de todos modos': 'Exportar mesmo assim',
      'Volver': 'Voltar',
      'Cerrar': 'Fechar',
      'Listo': 'Pronto',
      '✔ Listo': '✔ Pronto',
      'Cancelar': 'Cancelar',
      'Salir': 'Sair',
      'Entendido': 'Entendi',
      'Atacar y esquivar': 'Atacar e esquivar',
      'Quitar vida': 'Tirar vida',
      'Notas especiales': 'Notas especiais',
      'Animación de muerte': 'Animação de morte',
      'Interruptores': 'Interruptores',
      'Importar y exportar': 'Importar e exportar',
      'Revisar y exportar mod': 'Revisar e exportar mod',
      'Solo exportar (sin revisar otra vez)': 'Só exportar (sem revisar de novo)',
      'Guardando…': 'Salvando…',
      'Siguiente →': 'Próximo →',
      '← Anterior': '← Anterior',
      'Saltar tutorial': 'Pular tutorial',
      '✔ Terminar': '✔ Concluir',
      'Incluir al exportar': 'Incluir ao exportar',
      'No se exportará': 'Não será exportado',
      'Valores originales': 'Valores originais',
      'Quitar script': 'Remover script',
      'Importar script (.hxc)': 'Importar script (.hxc)',
      'Aún no hay scripts. Importa un .hxc para empezar.': 'Ainda não há scripts. Importe um .hxc para começar.',
      'Ojo: este navegador no deja guardar. Exporta tu chart antes de salir.': 'Este navegador não deixa salvar. Exporte o chart antes de sair.',
      'Sin espacio para guardar. Exporta el ZIP y libera memoria del navegador.': 'Sem espaço. Exporte o ZIP e liberte memória do navegador.',
      'Memoria llena en el navegador. Exporta el mod o borra datos antiguos.': 'Memória cheia. Exporte o mod ou apague dados antigos.'
    }
  };

  window.mlT = function (es) {
    let k = 'es';
    try { k = localStorage.getItem('ml-idioma') || 'es'; } catch (e) { }
    if (k === 'es') return es;
    return (DIC[k] && DIC[k][es]) || es;
  };

  const traducir = () => {
    let k = 'es';
    try { k = localStorage.getItem('ml-idioma') || 'es'; } catch (e) { }
    document.documentElement.lang = k;
    L.forEach(x => {
      if (x.n && x.n.isConnected) x.n.textContent = x[k] || x.es;
    });
    /* botones de modal abiertos: título h3 y botones de acción comunes */
    if (modalEl) {
      const h = modalEl.querySelector('h3');
      if (h && DIC[k] && DIC[k][h.dataset.es || h.textContent]) {
        if (!h.dataset.es) h.dataset.es = h.textContent;
        h.textContent = DIC[k][h.dataset.es] || h.dataset.es;
      }
      modalEl.querySelectorAll('button').forEach(b => {
        const es = b.dataset.es || b.textContent;
        if (!b.dataset.es) b.dataset.es = b.textContent;
        if (DIC[k] && DIC[k][es]) b.textContent = DIC[k][es];
        else if (k === 'es') b.textContent = b.dataset.es;
      });
    }
  };
  addEventListener('ml-idioma', traducir);
  /* re-traducir al abrir modales */
  const obs = new MutationObserver(() => setTimeout(traducir, 0));
  obs.observe(document.body, { childList: true, subtree: true });
  traducir();
})();
