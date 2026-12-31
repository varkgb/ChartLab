/* Revisa el chart: notas encimadas, muy pegadas, fuera de cuadrícula o después del final */
(() => {
  // t = milisegundos, d = carril
  function revisar(lista, bpm, largo) {
    const notas = [...lista].sort((a, b) => a.t - b.t);
    const paso = 60000 / bpm / 4; // una semicorchea (1/16)
    const avisos = [], ultima = {};
    for (const { t, d } of notas) {
      const donde = `Segundo ${(t / 1000).toFixed(2)}, carril ${Math.trunc(d) + 1}:`;
      if (d in ultima) {
        const hueco = t - ultima[d];
        if (hueco < 10) avisos.push(`${donde} nota repetida o encimada`);
        else if (hueco < 80) avisos.push(`${donde} muy pegada a la anterior`);
      }
      ultima[d] = t;
      const desfase = Math.abs(t - Math.round(t / paso) * paso);
      if (desfase > 15) avisos.push(`${donde} fuera de la cuadrícula por ${desfase.toFixed(0)} ms`);
      if (t > largo) avisos.push(`${donde} está después del final`);
    }
    if (!notas.length) return 'No hay notas todavía.';
    return avisos.slice(0, 40).join('\n') || 'Todo bien: no encontré problemas.';
  }
  const b = document.createElement('button');
  b.textContent = '🐍 Revisar chart'; // extras.js localiza este botón por el 🐍
  $('test').after(b);
  b.onclick = () => alert(revisar(list(), bpm(), len));
})();
