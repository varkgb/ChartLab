
(() => {
  const b = document.createElement('button');
  let on = false, last = -1;
  b.textContent = '🥁 Metrónomo: no';
  b.onclick = () => {
    on = !on;
    b.textContent = '🥁 Metrónomo: ' + (on ? 'sí' : 'no')  
};
  $('test').after(b);
  (function tick() {
    playing ? requestAnimationFrame(tick) : setTimeout(tick, 200);
    if (!playing) {
      last = -1;
      return    
}
    const n = Math.floor(cur * bpm() / 60000);
    if (n === last) return;
    last = n;
    if (!on || !ac) return;
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
    o.frequency.value = n % 4 ? 900 : 1500;
    v.gain.setValueAtTime(.25, t);
    v.gain.exponentialRampToValueAtTime(.001, t + .06);
    o.connect(v).connect(ac.destination);
    o.start(t);
    o.stop(t + .07)
  })()
})();
