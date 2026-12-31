function stop() {
  playing = false;
  for (const n of srcs) n.stop();
  srcs = [];
  $('play').textContent = '▶ Play';
  $('pb').textContent = '▶';
  dirty = true
}
