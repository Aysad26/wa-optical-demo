(() => {
  if (!('IntersectionObserver' in window)) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const allowed = () => !reduce.matches && !connection?.saveData;

  for (const card of document.querySelectorAll('[data-project-preview]')) {
    const video = card.querySelector('video[data-src]');
    const toggle = card.querySelector('.wa-preview-toggle');
    if (!video || !toggle) continue;
    const title = card.dataset.previewName || 'ЦНИИМФ';
    let visible = false, paused = false, failed = false, fallbackTried = false;
    let awaitingGesture = false;

    function label() {
      const stopped = paused || awaitingGesture;
      toggle.toggleAttribute('data-paused',stopped);
      toggle.setAttribute('aria-label',`${stopped ? 'Воспроизвести' : 'Приостановить'} видео ${title}`);
    }
    function fail() {
      const fallback = video.dataset.fallback;
      if (fallback && !fallbackTried && allowed()) {
        fallbackTried = true;
        video.src = fallback;
        sync();
      } else {
        failed = true;
        sync();
      }
    }
    function sync() {
      if (!allowed() || failed) {
        video.pause();
        card.removeAttribute('data-video-ready');
        card.removeAttribute('data-preview-moving');
        toggle.hidden = true;
        return;
      }
      if (!visible || document.hidden || paused || awaitingGesture) {
        video.pause();
        card.removeAttribute('data-preview-moving');
        return;
      }
      if (!video.hasAttribute('src')) {
        video.muted = true;
        if (video.dataset.fallback && !video.canPlayType('video/webm; codecs="vp9"')) {
          fallbackTried = true;
          video.src = video.dataset.fallback;
        } else video.src = video.dataset.src;
      }
      if (video.paused) video.play().catch(error => {
        if (error.name === 'AbortError') return;
        if (error.name === 'NotAllowedError') {
          awaitingGesture = true;
          label();
          toggle.hidden = false;
        } else if (error.name === 'NotSupportedError') {
          if (!video.error) fail();
        }
      });
    }

    video.addEventListener('playing', () => {
      if (failed || !allowed() || !visible || document.hidden || paused) return;
      card.setAttribute('data-video-ready','');
      card.setAttribute('data-preview-moving','');
      toggle.hidden = false;
    });
    video.addEventListener('pause', () => card.removeAttribute('data-preview-moving'));
    video.addEventListener('error', fail);
    toggle.addEventListener('click', () => {
      if (awaitingGesture) awaitingGesture = false;
      else paused = !paused;
      label(); sync();
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .4;
      sync();
    },{threshold:.4}).observe(video.parentElement);
    document.addEventListener('visibilitychange',sync);
    reduce.addEventListener?.('change',sync);
    connection?.addEventListener?.('change',sync);
  }
})();
