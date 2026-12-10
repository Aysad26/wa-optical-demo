/* A short aperture movement on entering a project plate. Start from a legible frame. */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion:reduce)');
  if (reduce.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const plates = document.querySelectorAll('.works .card_img,.case-gallery-grid .case-shot,.case-related-grid .case-related-card');
  const watcher = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      watcher.unobserve(entry.target);
      if (reduce.matches) continue;
      entry.target.animate([{clipPath:'inset(0 0 8% 0)',transform:'translateY(8px)'},{clipPath:'inset(0)',transform:'translateY(0)'}],{duration:580,easing:'cubic-bezier(.22,.74,.24,1)'});
    }
  },{threshold:.14});
  plates.forEach(x=>watcher.observe(x));
})();
