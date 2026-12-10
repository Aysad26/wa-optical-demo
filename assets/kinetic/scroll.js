/* Four registered color separations made directly from the original case cover.
   Scroll position determines the actual resolution in each offset print strip. */
(() => {
  const box = document.querySelector('#works .project:first-child .project-visual');
  const source = box?.querySelector('img');
  if (!box || !source || !('IntersectionObserver' in window)) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const overlay = document.createElement('canvas');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.className = 'wa-resolution-pass';
  const ink = overlay.getContext('2d');
  if (!ink) return;
  let levels, near = false, listening = false, raf = 0, lastFrame = '', invalid = true;
  const clamp = v => Math.max(0, Math.min(1, v));
  // The jagged diagonal is correlated across rows: it reads as a scan, not confetti.
  const lanePhase = [0, .08, -.04, .12, -.09, .04, -.11, .09, -.035, .02, -.06, .045];
  const levelsAt = [.08, .23, .41, .56];

  function separations() {
    const levels = [];
    for (const width of [28, 56, 112, 224]) {
      const tile = document.createElement('canvas');
      tile.width = width;
      tile.height = Math.max(1, Math.round(width * source.naturalHeight / source.naturalWidth));
      const g = tile.getContext('2d', {alpha:false});
      if (!g) return;
      g.imageSmoothingQuality = 'high';
      g.drawImage(source, 0, 0, tile.width, tile.height);
      levels.push(tile);
    }
    return levels;
  }

  function paint() {
    raf = 0;
    if (!near || reduce.matches || !source.complete || !source.naturalWidth || document.hidden) return;
    const r = box.getBoundingClientRect(), vh = document.documentElement.clientHeight;
    if (!r.width || !r.height || !vh) return;
    // Fits either an editorial desktop cover or one mobile card; the full
    // print is reached before its caption comes into view.
    const travel = Math.max(140, Math.min(vh * .62, r.height * .86));
    const p = clamp((vh * .985 - r.top) / travel);
    if (p >= 1) {
      overlay.hidden = true;
      lastFrame = '';
      return;
    }
    // There is no high-DPI render target: the top quality layer is the
    // original native <img>. The overlay contains only deliberately coarse ink.
    const w = Math.min(1040, Math.max(1, Math.round(r.width)));
    const h = Math.max(1, Math.round(w * r.height / r.width));
    const frame = Math.round(144 * p) + ':' + w + ':' + h;
    if (lastFrame === frame && !invalid) return;
    if (!levels) {
      try { levels = separations(); }
      catch { return; }
      if (!levels) return;
    }
    if (overlay.width !== w || overlay.height !== h) {
      overlay.width = w; overlay.height = h;
    }
    ink.imageSmoothingEnabled = false; ink.clearRect(0,0,w,h);
    const rows = w < 500 ? 8 : 12;
    const cols = w < 500 ? 12 : 18;
    for (let row = 0; row < rows; row++) {
      const y0 = Math.round(row*h/rows), y1 = Math.round((row+1)*h/rows);
      let run = 0, previous = -1;
      // Merge contiguous cells of the same resolution: at most four
      // draws per row, and zero for cells already showing the original.
      for (let col = 0; col <= cols; col++) {
        let level = -2;
        if (col < cols) {
          const local = p * 1.43 - .43 * (row+.5)/rows - .30 * (col+.5)/cols - lanePhase[row];
          level = levelsAt.findIndex(limit => local < limit);
        }
        if (col && previous !== level && previous >= 0) {
          const t = levels[previous];
          const x0 = Math.round(run*w/cols), x1 = Math.round(col*w/cols);
          ink.save();
          ink.beginPath();ink.rect(x0,y0,x1-x0,y1-y0);ink.clip();
          // Scale the same complete print through every aperture. Source
          // samples stay perfectly registered across all strip boundaries.
          ink.drawImage(t, 0, 0, w, h);
          ink.restore();
        }
        if (!col || previous !== level) run = col;
        previous = level;
      }
    }
    if (!overlay.isConnected) {
      box.classList.add('wa-resolution-source');
      box.append(overlay);
    }
    overlay.hidden = false; lastFrame = frame; invalid = false;
  }
  const queue = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(paint); };
  function sync() {
    const should = near && !reduce.matches && !document.hidden;
    if (should && !listening) {
      window.addEventListener('scroll', queue, {passive:true});
      window.addEventListener('resize', queue, {passive:true});
      listening = true;
    } else if (!should && listening) {
      window.removeEventListener('scroll', queue); window.removeEventListener('resize', queue);
      cancelAnimationFrame(raf); raf=0; listening=false;
    }
    if (should) { invalid = true; queue(); }
    else { overlay.hidden = true; lastFrame=''; }
  }
  const intersection = new IntersectionObserver(([entry]) => {
    near=entry.isIntersecting; sync();
  },{rootMargin:'150px 0px'});
  intersection.observe(box);
  source.addEventListener('load', () => { levels=null; invalid=true; if (near) queue(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => {
    invalid=true; if (listening) queue();
  }).observe(box);
  if (reduce.addEventListener) reduce.addEventListener('change', sync);
  else if (reduce.addListener) reduce.addListener(sync);
  document.addEventListener('visibilitychange', sync);
})();
