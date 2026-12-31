function picker(box, label, accept) {
  el(box, 'div', label);
  const i = el(box, 'input');
  i.type = 'file';
  i.multiple = true;
  if (accept && !/image|png/.test(accept)) i.accept = accept;
  return i
}

function rhythm() {
  modal('Ritmo y velocidad', box => {
    const c = beatCfg();
    const
      num = (label, value, min, max, step, fn) => {
        el(box, 'div', label);
        const i = el(box, 'input');
        i.type = 'number';
        i.min = min;
        i.max = max;
        i.step = step;
        i.value = value;
        i.style.width = '100%';
        i.onchange = () => {
          const v = +i.value;
          if (i.value !== '' && v >= min && v <= max) {
            fn(v);
            saveScene()          
} else i.value = value        
}
      };
    const set = (k, v) => {
      scene.beat = { ...beatCfg(), [k]: v }    
};
    el(box, 'b', 'Iconos');
    num('Laten cada cuántos beats (1 = en cada beat)', c.every, .25, 8, .25, v => set('every', v));
    num('Latencia en milisegundos (positivo = más tarde)', c.delay, -1000, 1000, 10, v => set('delay', v));
    num('Fuerza del latido (0 = quietos)', c.power, 0, 1, .05, v => set('power', v));
    el(box, 'b', 'Pose al tocar nota');
    el(box, 'div', 'Aplica al jugador Y al enemigo (y extras que canten).');
    num('Delay de pose tras golpear (ms; tiempo que se queda en la dirección)', (scene.singHoldMs ?? 650), 50, 3000, 50, v => {
      scene.singHoldMs = v;
      try { localStorage.setItem('fnf-singHold', String(v)); } catch (e) {}
      scene.custom = true;
    });
    for (const e of [ent('bf'), ent('dad'), ent('gf'), ...scene.list.filter(q => q.kind === 'extra')]) {
      el(box, 'b', (LABEL[e.kind] || 'Extra') + ': ' + e.name);
      num('Velocidad de la animación idle (1 = normal, 2 = doble)', e.idleSpeed || 1, .1, 4, .1, v => {
        e.idleSpeed = v;
        scene.custom = true      
});
      num('Baila cada cuántos beats', e.danceEvery || 1, .25, 8, .25, v => {
        e.danceEvery = v;
        scene.custom = true      
})
    }
    btn(box, '▶ Probar', () => {
      closeModal();
      if (editing) {
        editing = false;
        sel = null;
        $('pb').style.display = '';
        bar()      
}
      reset();
      start()    
}, 'main');
    btn(box, 'Volver', pauseMenu)
  })
}

