/* Editor: arriba canción/mod/ajustes; abajo largo de nota, opciones y barra principal */
{
  const crear = (tag, id, cls) => Object.assign(document.createElement(tag), { id, className: cls || '' });
  const fila = id => $(id).closest('.r'), aj = document.querySelector('details.aj');
  const cab = crear('div', 'cab'), herr = crear('details', 'herr'), largos = crear('div', 'largos', 'r'), notas = crear('div', 'notas', 'r'), est = crear('div', 'estado');
  const dock = fila('play'), ir = document.querySelector('input[placeholder^="Ir al"]');
  herr.innerHTML = '<summary>📁 Mod</summary>';
  aj.querySelector('summary').textContent = '⚙ Ajustes';
  fila('song').before(cab);
  herr.append(fila('mod'), fila('aud'));
  cab.append(fila('song'), herr, aj);
  if (ir) aj.append(ir);
  const hold = $('hold'), marcar = () => [...largos.children].forEach((b, k) => b.classList.toggle('on', hold.options[k].value === hold.value));
  for (const o of hold.options) {
    const b = crear('button', '');
    b.type = 'button';
    b.textContent = +o.value ? '×' + o.value : 'Normal';
    b.onclick = () => { hold.value = o.value; hold.dispatchEvent(new Event('change')); marcar(); };
    largos.append(b);
  }
  hold.hidden = true;
  $('seek').removeAttribute('style');
  notas.append(hold, $('snap'), $('ntype'), $('evs'), $('auto'));
  dock.id = 'dock';
  dock.prepend($('undo'), $('rec'), $('play'), $('test'));
  $('msg').after(largos, notas, $('seek'), dock);
  $('c').before(est);
  marcar();
  setInterval(() => {
    marcar();
    const t = $('seek').value / 1000 | 0;
    const txt = `🎵 ${$('name').value} · ${ES[$('dif').value] || $('dif').value} · ${t / 60 | 0}:${String(t % 60).padStart(2, '0')} · ✏ ${+hold.value ? 'Larga x' + hold.value : 'Nota'} ${$('ntype').value} 1/${$('snap').value}`;
    if (txt !== est.textContent) est.textContent = txt;
  }, 250);
}
/* Selectores de archivos: salir de horizontal antes de abrirlos */
{
  const soltar = () => {
    if (mode !== 'h') return;
    document.fullscreenElement && document.exitFullscreen().catch(() => {});
    try { screen.orientation.unlock(); } catch {}
  };
  new MutationObserver(() => {
    const m = document.querySelector('#stage .modal');
    if (m?.querySelector('input[type=file]')) { document.body.append(m); soltar(); }
  }).observe($('stage'), { childList: true, subtree: true });
  document.addEventListener('click', e => e.target.type === 'file' && soltar(), true);
  const clic = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () { this.type === 'file' && soltar(); clic.call(this); };
}
