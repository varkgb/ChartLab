/* T6: deshacer y rehacer siempre arriba; abajo reproducir, chartear y herramientas; luego las notas */
{
  const barra = document.createElement('div');
  barra.id = 'barra';
  $('estado').before(barra);
  barra.append($('estado'), $('undo'), $('redo'));
  $('undo').textContent = '↩';
  $('redo').textContent = '↪';
  $('undo').setAttribute('aria-label', 'Deshacer');
  $('redo').setAttribute('aria-label', 'Rehacer');
  const dock = $('dock');
  dock.style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';
  $('msg').after($('seek'), dock, $('largos'), $('notas'));
  dock.prepend($('play'), $('test'), $('rec'));
  for (const o of $('snap').options) o.textContent = 'Rejilla ' + o.textContent;
  $('ntype').options[0].textContent = 'Nota: normal';
}
