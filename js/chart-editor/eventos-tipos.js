/* ---------- eventos ---------- */
const
  EASE = [
    ['linear', 'Suave (linear)'],
    ['cubeInOut', 'Fluido (cubeInOut)'],
    ['quadInOut', 'Fluido suave (quadInOut)'],
    ['sineInOut', 'Onda suave (sineInOut)'],
    ['cubeOut', 'Desacelera al llegar'],
    ['expoOut', 'Muy fluido al final'],
    ['INSTANT', 'De golpe'],
    ['_chart', 'Dejar el del chart importado']
  ],
  CH = [['0', 'Jugador'], ['1', 'Enemigo'], ['2', 'GF']],
  TG = [['bf', 'Jugador'], ['dad', 'Enemigo'], ['gf', 'GF']];
/* campo: [clave, texto, tipo, valor inicial, opciones] ; sec = segundos que se guardan como steps */
const
  EV = {
    FocusCamera: [
      '🎥 Mover cámara a alguien',
      [
        ['char', '¿A quién?', 'sel', '0', [...CH, ['-1', 'Punto libre']]],
        ['x', 'Mover a los lados (+ derecha)', 'num', 0],
        ['y', 'Mover arriba/abajo (+ abajo)', 'num', 0],
        ['duration', 'Segundos que tarda', 'sec', .5],
        ['ease', 'Cómo se mueve', 'sel', 'linear', EASE]]],
    ZoomCamera: [
      '🔍 Zoom de cámara',
      [
        ['zoom', 'Zoom (1 = normal, 1.3 = cerca)', 'num', 1.3],
        ['duration', 'Segundos que tarda', 'sec', .5],
        ['ease', 'Cómo se mueve', 'sel', 'linear', EASE]]],
    SetCameraBop: [
      '🥁 Zoom al ritmo',
      [['rate', 'Cada cuántos beats', 'num', 1], ['intensity', 'Fuerza (0 = quitar)', 'num', 2]]],
    PlayAnimation: ['🕺 Hacer una animación', [['target', '¿Quién?', 'charfrom', 'bf'], ['anim', 'Animación', 'anim', '']]],
    IntroAnim: [
      '🎬 Animación al principio (antes del 3-2-1)',
      [
        ['target', '¿Quién actúa?', 'charfrom', 'dad'],
        ['anim', 'Nombre de la animación', 'anim', ''],
        ['dur', 'Segundos de espera antes del conteo', 'num', 3],
        ['snd', '¿Hay sonido/música de intro?', 'sel', '0', [['0', 'No'], ['1', 'Sí (cárgalo abajo)']]]]],
    ScrollSpeed: [
      '⏩ Cambiar velocidad de las flechas',
      [['scroll', 'Nueva velocidad (ej. 3)', 'num', 3], ['duration', 'Segundos que tarda', 'sec', .5]]],
    ChShake: ['📳 Temblor (shake)', [['power', 'Fuerza de 1 a 10', 'num', 3], ['dur', 'Segundos que dura', 'num', .5]]],
    ChFlash: ['⚡ Destello', [['color', 'Color', 'color', '#ffffff'], ['dur', 'Segundos', 'num', .4]]],
    ChSound: [
      '🔊 Reproducir un sonido',
      [['file', 'Archivo (se elige al guardar)', 'txt', 'sfx']]],
    ChText: [
      '💬 Texto en pantalla',
      [
        ['text', '¿Qué dice?', 'txt', '¡Vamos!'],
        ['color', 'Color', 'color', '#ffffff'],
        ['size', 'Tamaño', 'num', 48],
        ['y', 'Dónde', 'sel', '360', [['150', 'Arriba'], ['360', 'Centro'], ['560', 'Abajo']]],
        ['dur', 'Segundos en pantalla', 'num', 2],
        ['out', 'Segundos para desaparecer (0 = de golpe)', 'num', .5]]],
    ChFade: [
      '🌑 Oscurecer o aclarar (legacy)',
      [
        ['mode', 'Qué hace', 'sel', 'out', [['out', 'Oscurecer'], ['in', 'Volver a aclarar']]],
        ['color', 'Color de la pantalla', 'color', '#000000'],
        ['dur', 'Segundos', 'num', 1]]],
    FadeOut: [
      '⬛ Fade out (oscurecer)',
      [
        ['color', 'Color final (negro, rojo…)', 'color', '#000000'],
        ['dur', 'Segundos hasta llenar la pantalla', 'num', 1]]],
    FadeIn: [
      '⬜ Fade in (aclarar)',
      [
        ['color', 'Color desde el que aclara', 'color', '#000000'],
        ['dur', 'Segundos hasta quitar el color', 'num', 1]]],
    ChAngle: [
      '🌀 Girar la cámara',
      [
        [
          'mode',
          'Tipo de movimiento',
          'sel',
          'suave',
          [['suave', 'Suave (se queda inclinada)'], ['vaiven', 'Vaivén'], ['erratico', 'Errático']]],
        ['every', 'Cada cuántos segundos (vaivén/errático)', 'num', .25],
        ['angle', 'Grados (0 = derecho)', 'num', 10],
        ['dur', 'Segundos', 'num', .5]]],
    ChIntro: [
      '🎬 Texto de intro',
      [
        ['text', '¿Qué dice?', 'txt', 'Mi canción'],
        ['color', 'Color', 'color', '#ffffff'],
        ['line', 'Color del borde', 'color', '#000000'],
        ['size', 'Tamaño', 'num', 72],
        ['y', 'Dónde', 'sel', '360', [['150', 'Arriba'], ['360', 'Centro'], ['560', 'Abajo']]],
        ['dur', 'Segundos en pantalla', 'num', 3],
        ['in', 'Entrada', 'sel', 'fade', [['fade', 'Aparecer'], ['drop', 'Caer'], ['zoom', 'Zoom']]],
        ['out', 'Salida: segundos para desaparecer (0 = de golpe)', 'num', .5]]],
    ChArrow: [
      '↔ Mover flechas',
      [
        ['who', '¿Cuáles?', 'sel', '2', [['0', 'Jugador'], ['1', 'Enemigo'], ['2', 'Todas']]],
        ['x', 'A los lados (+ derecha, 0 = normal)', 'num', 0],
        ['y', 'Arriba/abajo (+ abajo, 0 = normal)', 'num', 0],
        ['dur', 'Segundos', 'num', .5]]],
    ChMove: [
      '📦 Mover un objeto',
      [
        ['name', 'Objeto', 'prop', ''],
        ['x', 'A los lados (0 = su lugar)', 'num', 100],
        ['y', 'Arriba/abajo (0 = su lugar)', 'num', 0],
        ['dur', 'Segundos', 'num', .5]]],
    ChProp: [
      '👁 Mostrar u ocultar un objeto',
      [['name', 'Objeto', 'prop', ''], ['show', 'Qué hace', 'sel', '0', [['0', 'Ocultar'], ['1', 'Mostrar']]]]],
    PropAnim: [
      '▶️ Animación de objeto (activar / apagar)',
      [
        ['name', 'Objeto', 'prop', ''],
        ['action', 'Acción', 'sel', 'auto', [
          ['auto', 'Auto (si está on → apaga; si está off → enciende)'],
          ['on', 'Forzar animación ON'],
          ['off', 'Forzar animación OFF']]]]],
    ChVhs: [
      '📼 Efecto VHS / estática en pantalla',
      [
        ['inten', 'Intensidad (0.1 – 1)', 'num', .45],
        ['dur', 'Segundos (0 = hasta otro VHS)', 'num', 2],
        ['color', 'Tinte', 'color', '#88ff88']]],
    ChFollow: [
      '🎥 Objeto sigue la cámara',
      [['name', 'Objeto', 'prop', ''], ['eje', 'Seguimiento', 'sel', 'xy', [['xy', 'Fijo en pantalla (X e Y)'], ['x', 'Solo eje X'], ['y', 'Solo eje Y'], ['no', 'Dejar de seguir']]]]],
    ChVideoBg: [
      '🎬 Video de fondo (sin personajes)',
      [
        ['on', '¿Activar video de fondo?', 'sel', '1', [['1', 'Sí: solo video + flechas + barra'], ['0', 'No: volver a personajes']]]]],
    ChChangeChar: [
      '🔄 Cambiar quién canta',
      [
        ['quien', '¿A quién cambias?', 'charfrom', 'dad'],
        ['por', '¿Por cuál personaje?', 'charto', ''],
        ['dur', 'Segundos de transición (0 = de golpe)', 'num', 0]]]
  };
const sec_ = t => (t / 1000).toFixed(2), evName = q => EV[q.e]?.[0] || q.e;
let evT = 0;
const EVCATS = {
  'Cámara': ['FocusCamera', 'ZoomCamera', 'SetCameraBop', 'ChAngle', 'ChShake', 'ChFollow'],
  'Pantalla': ['FadeOut', 'FadeIn', 'ChVhs', 'ChFlash', 'ChFade', 'ChText', 'ChIntro', 'ChSound', 'ChVideoBg'],
  'Flechas': ['ScrollSpeed', 'ChArrow'],
  'Personajes y objetos': ['IntroAnim', 'PlayAnimation', 'ChMove', 'ChProp', 'PropAnim', 'ChChangeChar', 'cambiar_turno']
};
const EVINFO = {
  FocusCamera: 'La cámara mira a un personaje o punto.', ZoomCamera: 'Acerca o aleja la cámara.',
  SetCameraBop: 'La cámara salta con el ritmo.', ChAngle: 'Inclina o mece la cámara.', ChShake: 'La pantalla tiembla.',
  ChFlash: 'Un destello de color.', ChFade: 'Va a negro o vuelve (legacy).',
  FadeOut: 'Oscurece la pantalla al color elegido (puedes usarlo en cualquier momento).',
  FadeIn: 'Aclara desde el color elegido hasta ver el escenario.',
  ChSound: 'Reproduce un sonido importado en ese segundo de la canción.',
  ChText: 'Escribe un mensaje.', ChIntro: 'Título grande animado.',
  ScrollSpeed: 'Flechas más rápidas o lentas.', ChArrow: 'Cambia de lugar las flechas.',
  IntroAnim: 'Antes del 3-2-1: un personaje hace su animación (como Tricky saliendo). Espera los segundos que indiques y opcionalmente reproduce un sonido.',
  PlayAnimation: 'Un personaje hace un gesto.', ChMove: 'Desliza un objeto.', ChProp: 'Aparece o desaparece un objeto.',
  PropAnim: 'Enciende o apaga la animación de un objeto/decoración en ese momento (como los VHS o props de Expurgation).',
  ChVhs: 'Efecto de estática/VHS sobre la pantalla (estilo Expurgation).',
  ChChangeChar: 'Cambia quién canta en el carril del enemigo (o jugador). Usa el extra en el sitio del enemigo.',
  ChVideoBg: 'Pone un video de fondo y oculta los personajes: solo se ven flechas, barra de vida e iconos.',
  ChFollow: 'El objeto acompaña a la cámara hasta que lo canceles.'
};
/* los tipos sin categoría (de otros archivos) salen en «Otros» */
function evCats() {
  const usados = Object.values(EVCATS).flat(), otros = Object.keys(EV).filter(k => !usados.includes(k));
  return otros.length ? { ...EVCATS, Otros: otros } : EVCATS
}

/* ---------- cambiar_turno: a quién van las notas del modo Unificado ---------- */
EV.cambiar_turno = ['🎤 Cambiar turno', [['quien', '¿Quién canta desde aquí?', 'sel', 'player']]];
Object.defineProperty(EV.cambiar_turno[1][0], 4, {
  get: () => [['player', 'Jugador'], ['opponent', 'Enemigo'],
    ...scene.list.filter(q => q.kind === 'extra').map(e => ['canta-' + e.id, e.name])]
});
EVINFO.cambiar_turno = 'Las notas unificadas que sigan son de este personaje.';
