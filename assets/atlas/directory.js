/* The overview sits opposite the index; previewing a link never changes navigation. */
(() => {
  const frame = document.querySelector('[data-plate-directory] .atlas-directory-picture');
  const index = frame?.closest('.wa-art-hero')?.querySelector('.link-w-arrow-list');
  const links = [...index?.querySelectorAll('[data-plate-key]') ?? []];
  const picture = frame?.querySelector('img');
  if (!picture || !links.length) return;

  const overview = picture.getAttribute('src');
  const desktop = matchMedia('(min-width: 1101px)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const plates = {
    development: 'development-spheres.svg?v=optical2',
    design: 'design-type.svg?v=clean-03',
    gov: 'civic-model.svg?v=clean-03',
    crm: 'crm-classic.svg?v=optical3',
    support: 'support-contact.svg?v=clean-03'
  };
  let hovered = null, focused = null, shown = null, transition, request = 0;
  let hoverIntent;

  async function sync() {
    const key = desktop.matches ? hovered ?? focused : null;
    const ticket = ++request;
    links.forEach(a => a.toggleAttribute('data-plate-visible', a.dataset.plateKey === key));
    if (shown === key) return;
    const source = key ? '/wa-optical-demo/assets/optical-services/' + plates[key] : overview;
    const next = new Image();
    next.src = source;
    try { await next.decode(); } catch { return; }
    if (ticket !== request) return;
    transition?.cancel();
    picture.src = source;
    shown = key;
    if (!reduce.matches && picture.animate) {
      transition = picture.animate([{opacity: .72}, {opacity: 1}], {duration: 170, easing: 'ease-out'});
    }
  }

  for (const link of links) {
    link.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch' || !pointer.matches || !desktop.matches) return;
      clearTimeout(hoverIntent);
      // Skimming the index should not flash through every optical plate.
      hoverIntent = setTimeout(() => {
        hovered = link.dataset.plateKey;
        sync();
      }, 110);
    });
    link.addEventListener('pointerleave', () => {
      clearTimeout(hoverIntent);
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) {
        clearTimeout(hoverIntent);
        hovered = null;
        focused = link.dataset.plateKey;
        sync();
      }
    });
    link.addEventListener('blur', () => {
      if (focused !== link.dataset.plateKey) return;
      focused = null;
      sync();
    });
  }
  index.addEventListener('pointerleave', () => {
    clearTimeout(hoverIntent);
    hovered = null;
    sync();
  });
  desktop.addEventListener('change', () => {
    clearTimeout(hoverIntent);
    hovered = null;
    sync();
  });
  reduce.addEventListener('change', () => { if (reduce.matches) transition?.cancel(); });
})();
