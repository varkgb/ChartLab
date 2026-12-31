/* Menú único de importación, agrupado por categorías */
function importarTodo() {
  if (testing) leave();
  stop();
  /* lo que dibuja en el escenario abre primero la vista horizontal */
  const escena = fn => async () => {
    if (mode !== 'h') { closeModal(true); await openStage(); closeModal(true); }
    fn();
  };
  full('📥 Importar', (box, close) => {
    const cat = (titulo, items) => {
      el(box, 'h3', titulo);
      const g = el(box, 'div', null, 'grid');
      for (const [n, f] of items) btn(g, n, f);
    };
    cat('🧍 Personajes', [
      ['Jugador', () => importChar('bf')],
      ['Enemigo', () => importChar('dad')],
      ['Girlfriend', () => importChar('gf')],
      ['Extra', () => importChar('extra')],
      ['Iconos', escena(() => importIcons())]]);
    cat('🖼 Escenario', [
      ['Fondo', escena(() => importImages('bg'))],
      ['Objeto', escena(() => importImages('prop'))]]);
    cat('🏹 Flechas', [
      ['Texturas de flechas', escena(() => importArrows(importarTodo))],
      ['Instakill, daño y especiales', () => specialMenu()]]);
    cat('🎵 Canción y mod', [
      ['Audio', () => $('aud').onclick()],
      ['Chart, metadata o mod ZIP', () => importarMenu()]]);
    btn(box, 'Cerrar', close, 'main');
  });
}
{
  const b = document.createElement('button');
  b.id = 'imp';
  b.textContent = '📥 Importar';
  b.onclick = importarTodo;
  const fila = $('zip').parentNode;
  fila.style.flexWrap = 'wrap';
  fila.insertBefore(b, $('zip'));
}
