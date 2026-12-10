import {advanceAssembly} from '../scene17/assembly-motion.js';
import {paintImageGrid} from '../scene17/image-griddler.js';
import {createStudySurface} from '../scene17/study-kit.js';

const pointer = matchMedia('(hover: hover) and (pointer: fine)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const controllers = new Map();
const activeSurfaces = new Map();
const mountAhead = '320px 0px';
const introThreshold = .30;
const IO = typeof IntersectionObserver === 'function';
const nearby = IO ? new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) controllers.get(entry.target)?.prepare();
}, {rootMargin:mountAhead}) : null;
const inView = IO ? new IntersectionObserver(entries => {
  for (const entry of entries) controllers.get(entry.target)?.setVisibility(entry);
}, {threshold:[0,.01,introThreshold]}) : null;
const resizes = typeof ResizeObserver === 'function' ? new ResizeObserver(entries => {
  for (const {target} of entries) activeSurfaces.get(target)?.();
}) : null;
if (!resizes) window.addEventListener('resize', () => {
  for (const resize of activeSurfaces.values()) resize();
}, {passive:true});

function artwork(kind, slug) {
  const image = new Image(720,540);
  image.alt = '';
  image.className = 'griddler-' + kind;
  image.decoding = 'async';
  const loaded = new Promise((resolve,reject) => {
    image.addEventListener('load',resolve,{once:true});
    image.addEventListener('error',reject,{once:true});
  });
  image.src = '/wa-optical-demo/assets/optical-services/' + kind + '/' + slug + '.svg?v=clean-03';
  if (!image.decode) return loaded.then(() => image);
  // The load promise also handles browsers without decode; avoid a second
  // unhandled rejection when a resource fails in a browser with decode.
  loaded.catch(() => {});
  return image.decode().then(() => image);
}

for (const card of document.querySelectorAll('[data-card-griddler]')) {
  const visual = card.querySelector('.svc-visual');
  const slug = card.dataset.cardGriddler;
  if (!visual || !/^[a-z]+(?:-[a-z]+)*$/.test(slug)) continue;

  let plate = null, object = null, preparing = false;
  let visible = !IO, ratio = IO ? 0 : 1;
  let hovered = false, focused = false, seen = false, pendingIntro = 0;
  let surface = null, raster = null, raf = 0, last = null, dirty = false;
  let progress = 1, velocity = 0;
  const hoverRequested = () => pointer.matches && (hovered || focused);
  const allowed = () => !reduced.matches && !document.hidden;

  function release() {
    cancelAnimationFrame(raf); raf = 0; last = null;
    activeSurfaces.delete(visual);
    resizes?.unobserve(visual);
    surface?.dispose(); surface = null;
    plate?.removeAttribute('data-griddler-animated');
    if (raster) raster.width = raster.height = 1;
    raster = null; progress = 1; velocity = 0;
  }

  function cancelIntro() { clearTimeout(pendingIntro); pendingIntro = 0; }

  function schedule() { if (!raf) raf = requestAnimationFrame(draw); }

  function target() { return !seen || hoverRequested() ? 0 : 1; }

  function draw(now) {
    raf = 0;
    if (!surface || !allowed()) { release(); return; }
    const pose = target();
    const elapsed = last === null ? 1 / 60 : Math.min(.075, Math.max(0, (now - last) / 1000));
    const previous = progress;
    ({progress,velocity} = advanceAssembly(progress,velocity,pose,elapsed));
    if (progress === 1 && pose === 1 && velocity === 0) { release(); return; }
    const {g,width,height,canvas} = surface;
    if (dirty || progress !== previous) {
      g.clearRect(0,0,width,height);
      paintImageGrid(g,raster,width,height,progress);
      canvas.hidden = false;
      plate.setAttribute('data-griddler-animated','');
      dirty = false;
    }
    canvas.dataset.phase = progress === pose ? 'grid' : pose === 0 ? 'unfolding' : 'joining';
    last = now;
    if (progress !== pose || velocity !== 0) schedule();
    else last = null;
  }

  function resize() {
    if (!surface) return;
    const box = visual.getBoundingClientRect();
    if (!box.width || !box.height) { release(); return; }
    if (surface.resize(box.width,box.height)) { dirty = true; schedule(); }
  }

  function createSurface(initialProgress) {
    try {
      raster = document.createElement('canvas');
      raster.width = 1200; raster.height = 900;
      const g = raster.getContext('2d');
      if (!g) return false;
      const scale = parseFloat(getComputedStyle(card).getPropertyValue('--object-scale')) || 1;
      const w = raster.width * scale, h = raster.height * scale;
      g.drawImage(object,(raster.width - w) / 2,(raster.height - h) / 2,w,h);
      surface = createStudySurface(plate);
      surface.canvas.classList.add('service-griddler');
      surface.canvas.hidden = true;
      progress = initialProgress; velocity = 0; dirty = true;
      activeSurfaces.set(visual,resize); resizes?.observe(visual);
      return true;
    } catch { release(); return false; }
  }

  function reconcile() {
    if (!allowed()) { cancelIntro(); release(); return; }
    if (!plate) { if (visible || hoverRequested()) prepare(); return; }
    if (!visible && !hoverRequested()) { cancelIntro(); release(); return; }
    if (!seen && ratio >= introThreshold && !pendingIntro) {
      // Let the divided silhouette appear before it joins, once per page view.
      pendingIntro = setTimeout(() => {
        pendingIntro = 0;
        if (!visible || ratio < introThreshold || !allowed()) return;
        seen = true;
        card.setAttribute('data-griddler-intro-done','');
        reconcile();
      },165);
    }
    if (!surface && target() === 0) createSurface(seen ? 1 : 0);
    if (surface) schedule();
  }

  async function prepare() {
    if (preparing || plate) return;
    preparing = true;
    try {
      const [paper,front] = await Promise.all([artwork('paper',slug),artwork('foreground',slug)]);
      object = front;
      plate = document.createElement('div');
      plate.className = 'griddler-plate';
      plate.setAttribute('aria-hidden','true');
      plate.append(paper,object);
      visual.append(plate);
      nearby?.unobserve(visual);
      reconcile();
    } catch {
      // Keep the original complete illustration if either layer is missing.
      nearby?.unobserve(visual);
    } finally { preparing = false; }
  }

  function setVisibility(entry) {
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    ratio = entry.intersectionRatio;
    if (reduced.matches && ratio >= introThreshold) {
      seen = true;
      card.setAttribute('data-griddler-intro-done','');
    }
    reconcile();
  }

  card.addEventListener('pointerenter',event => {
    if (event.pointerType === 'mouse') { hovered = true; reconcile(); }
  });
  card.addEventListener('pointerleave',() => { hovered = false; reconcile(); });
  card.addEventListener('focusin',event => { focused = event.target.matches(':focus-visible'); reconcile(); });
  card.addEventListener('focusout',event => {
    if (!card.contains(event.relatedTarget)) { focused = false; reconcile(); }
  });
  controllers.set(visual,{prepare,setVisibility,reconcile});
  nearby?.observe(visual); inView?.observe(visual);
  if (!nearby) prepare();
}

for (const media of [pointer,reduced]) media.addEventListener('change',sync);
document.addEventListener('visibilitychange',sync);
function sync() { for (const state of controllers.values()) state.reconcile(); }
