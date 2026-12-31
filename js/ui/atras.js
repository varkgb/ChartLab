/* Botón/gesto atrás: regresa un nivel sin salir de la página */
(() => {
  const VOLVER = ['Volver', 'Cerrar', 'Cancelar', 'No', 'Listo', '✔ Listo', 'Salir', 'Back', 'Close', 'Cancel', 'Done', '✔ Done', 'Exit', 'Voltar', 'Fechar', 'Pronto', '✔ Pronto', 'Sair', 'Got it', 'Entendi', 'Entendido'];
  const abierto = () => !!($('recp') || modalEl || mode === 'h' || testing);
  window.goBack = () => {
    const r = $('recp');
    if (r) return [...r.querySelectorAll('button')].find(b => /^←\s*(Volver|Back|Voltar)/i.test(b.textContent))?.click();
    if (modalEl) {
      const box = modalEl.firstChild || modalEl.querySelector('.box');
      const h3 = box?.querySelector('h3')?.textContent || '';
      if (/Guardando|Saving|Salvando/i.test(h3)) return;
      if (typeof modalStack !== 'undefined' && modalStack.length > 1) {
        const atrasBtn = [...(box?.querySelectorAll('button') || [])].find(b => /^←\s*Atrás/i.test(b.textContent));
        if (atrasBtn) return atrasBtn.click();
      }
      const b = [...(box?.querySelectorAll('button') || [])].find(b => VOLVER.includes(b.textContent) || VOLVER.includes(b.dataset?.es));
      return b ? b.click() : closeModal(true);
    }
    if (mode === 'h') {
      if (editing) {
        editing = false;
        sel = null;
        $('pb').style.display = '';
        bar();
        dirty = true;
        return pauseMenu()      
}
      return playing ? pauseMenu() : leave()
    }
    if (testing) leave()
  };
  let n = 0, esperando = false;
  function sync() {
    if (esperando) return;
    if (abierto()) {
      while (n < 2) history.pushState({ g: ++n }, '')    
} else if (n) {
      esperando = true;
      history.go(-n);
      n = 0    
}
  }
  addEventListener('popstate', e => {
    if (esperando) {
      esperando = false;
      return sync()    
}
    n = e.state?.g || 0;
    if (abierto()) goBack();
    sync()  
});
  if (history.state?.g) {
    esperando = true;
    history.go(-history.state.g)  
}
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  btn($('stage'), '← Atrás', () => goBack(), 'atrasH')
})();
