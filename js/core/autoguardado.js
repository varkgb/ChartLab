/* Autoguardado: con espera de 800 ms; inmediato al ocultar o cerrar */
(() => {
  let t, ocupado = 0;
  const ya = () => {
    clearTimeout(t);
    /* guardar en plena canción la traba: se hace después, en pausa o al salir */
    if (window.listo && !ocupado && (!playing || document.hidden)) {
      save();
      saveScene()    
}  
};
  const
    luego = e => {
      if (e.target.tagName === 'SELECT' && e.type !== 'change') return;
      clearTimeout(t);
      t = setTimeout(ya, 800)    
};
  for (const ev of ['pointerup', 'input', 'change', 'click']) document.addEventListener(ev, luego, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ya()  
}, true);
  addEventListener('pagehide', ya);
  /* no guardar mientras se cambia de canción, mod o se exporta */
  const bloquear = fn => async (...a) => {
    ocupado++;
    try {
      return await fn(...a)    
} finally {
      ocupado--    
}  
};
  openSong = bloquear(openSong);
  saveZip = bloquear(saveZip);
  const cambiar = goSlot;
  goSlot = async (d, s) => {
    ocupado++;
    let ok = false;
    try {
      await cambiar(d, s);
      ok = true    
} finally {
      if (!ok) ocupado--    
}  
}/* si sale bien la página se recarga: sigue bloqueado para no pisar el mod nuevo */
})();
