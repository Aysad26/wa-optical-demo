import {heroMarkScale} from './hero-fit.js';
import {ASSEMBLY_PITCH_RATIO, ASSEMBLY_SOURCE_SCALE} from './assembly-motion.js';
import {traceMark} from './study-kit.js';

const tau = 2 * Math.PI;
const ink = '#101521';

// Each set travels one cell of the monogram's grid in twelve seconds.
// Successive contours share a centre as the mark comes into focus.
function rings(g, pitch, ms, focus) {
  const phase = ms % 12000 / 12000;
  g.strokeStyle = ink;
  g.lineWidth = 1;
  for (let band = -1; band < 6; band++) {
    for (const step of [0, .25, .58]) {
      const r = band + step + phase;
      if (r <= 0 || r >= 5.6) continue;
      const offset = Math.sin(tau * step) * .072 * pitch * (1 - focus);
      g.globalAlpha = (.19 + .045 * focus) * Math.sin(Math.PI * r / 5.6) ** 2;
      g.beginPath();
      g.arc(offset, 0, pitch * r, 0, tau);
      g.stroke();
    }
  }
}

// Misregister two narrow strips of an outline. The original sign is untouched.
function shift(g, pitch, ms, impulse) {
  const scale = pitch * ASSEMBLY_SOURCE_SCALE / (83 * ASSEMBLY_PITCH_RATIO);
  const delay = Math.min((ms + 7650) % 9000, ms - impulse);
  const kick = delay < 90 ? 1 : delay < 160 ? -.46 : delay < 390 ? .3 * (390 - delay) / 230 : 0;
  g.scale(scale, scale);
  g.lineWidth = 1 / scale;
  const spread = 2.4 + 1.5 * Math.cos(tau * ms / 9000);
  for (const [top, bottom, dx] of [
    [-40, -15, 0], [-15, -12, kick * 7], [-12, 7, 0],
    [7, 12, -kick * 5], [12, 40, 0]
  ]) {
    g.save();
    g.beginPath();
    g.rect(-70, top, 140, bottom - top);
    g.clip();
    g.translate(dx - 41.5, -28.5);
    for (const side of [-1, 1]) {
      g.save();
      g.translate(side * spread, 0);
      g.beginPath();
      traceMark(g);
      g.strokeStyle = dx && side > 0 ? '#9ab828' : ink;
      g.globalAlpha = dx ? .6 : .19;
      g.stroke();
      g.restore();
    }
    g.restore();
  }
}

export function mount(stage, mode) {
  const field = document.createElement('canvas');
  const g = field.getContext('2d');
  if (!g) return;
  field.className = 'optical-field';
  field.setAttribute('aria-hidden', 'true');
  stage.append(field);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'optical-pause';
  stage.parentElement.append(button);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = !('IntersectionObserver' in window);
  let stopped = false, frame = 0, previous = null;
  let time = 0, focus = 0, impulse = -Infinity;
  let w, h, x, y, pitch;

  function paint() {
    g.clearRect(0, 0, w, h);
    g.save();
    g.translate(x, y);
    if (mode === 'rings') rings(g, pitch, time, focus);
    else shift(g, pitch, time, impulse);
    g.restore();
  }

  function resize() {
    const rect = field.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const host = stage.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    x = host.left - rect.left + host.width / 2;
    y = host.top - rect.top + host.height / 2;
    pitch = heroMarkScale(host.width, host.height) * 83 * ASSEMBLY_PITCH_RATIO;
    const ratio = Math.min(devicePixelRatio, 2, 1600 / w);
    field.width = Math.round(w * ratio);
    field.height = Math.round(h * ratio);
    g.setTransform(field.width / w, 0, 0, field.height / h, 0, 0);
    paint();
  }

  function tick(now) {
    const dt = previous === null ? 0 : now - previous;
    if (previous === null || dt >= 1000 / 30 - 1) {
      previous = now;
      time += Math.min(dt, 100);
      const phase = stage.querySelector('.study-canvas')?.dataset.phase;
      const target = ['joining', 'assembled', 'assembly', 'whole'].includes(phase) ? 1 : 0;
      focus += (target - focus) * (1 - Math.exp(-dt / 280));
      paint();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    previous = null;
    if (visible && !stopped && !reduce.matches && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  function control() {
    button.toggleAttribute('data-stopped', stopped);
    button.title = stopped ? 'Продолжить движение фона' : 'Остановить движение фона';
    button.setAttribute('aria-label', button.title);
  }

  control();
  button.addEventListener('click', () => {
    stopped = !stopped;
    control();
    sync();
  });
  if (mode === 'shift') {
    const react = () => { if (!stopped && !reduce.matches && time - impulse > 1200) impulse = time; };
    stage.addEventListener('pointerenter', react);
    stage.addEventListener('focus', react);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(stage);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(field);
  else window.addEventListener('resize', resize, {passive: true});
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener('change', () => { resize(); sync(); });
  resize();
  sync();
}
