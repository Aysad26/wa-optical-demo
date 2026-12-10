const cmsWorkTags = {
  "design": [
    "/wa-optical-demo/our-works/spbgik/",
    "/wa-optical-demo/our-works/sayt-seti-studiy-pilatesa-mvpilates/",
    "/wa-optical-demo/our-works/sayt-sanatoriya-beloe-solntse-federalnoy-tamozhennoy-sluzhby-rossii/",
    "/wa-optical-demo/our-works/voda/",
    "/wa-optical-demo/our-works/sayt-khrama-vsekh-svyatykh-na-kulishkakh/",
    "/wa-optical-demo/our-works/sayt-cniimf/",
    "/wa-optical-demo/our-works/sayt-kompanii-az-marine/"
  ],
  "support": [
    "/wa-optical-demo/our-works/spbgik/",
    "/wa-optical-demo/our-works/sayt-seti-studiy-pilatesa-mvpilates/",
    "/wa-optical-demo/our-works/sayt-sanatoriya-beloe-solntse-federalnoy-tamozhennoy-sluzhby-rossii/",
    "/wa-optical-demo/our-works/sayt-kompanii-az-marine/"
  ],
  "development": [
    "/wa-optical-demo/our-works/spbgik/",
    "/wa-optical-demo/our-works/sayt-seti-studiy-pilatesa-mvpilates/",
    "/wa-optical-demo/our-works/sayt-sanatoriya-beloe-solntse-federalnoy-tamozhennoy-sluzhby-rossii/",
    "/wa-optical-demo/our-works/voda/",
    "/wa-optical-demo/our-works/sayt-khrama-vsekh-svyatykh-na-kulishkakh/",
    "/wa-optical-demo/our-works/sayt-cniimf/",
    "/wa-optical-demo/our-works/sayt-kompanii-az-marine/"
  ]
};
const filters = document.querySelector('.work-filters');
const status = document.getElementById('filter-status');
function applyFilter() {
  const tag = new URLSearchParams(location.search).get('tag');
  const selected = Object.hasOwn(cmsWorkTags, tag) ? tag : null;
  for (const link of document.querySelectorAll('.filter_item')) {
    const active = new URL(link.href).searchParams.get('tag') === selected;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const paths = new Set(cmsWorkTags[selected]);
  let count = 0;
  for (const card of document.querySelectorAll('[data-work-path]')) {
    const tags = card.dataset.workTags;
    card.hidden = !!selected && !(tags ? tags.split(/\s+/).includes(selected) : paths.has(card.dataset.workPath));
    if (!card.hidden) count++;
  }
  if (status) status.textContent = 'Проектов в подборке: ' + count;
}
applyFilter();
if (status && filters) {
  filters.addEventListener('click', event => {
    const link = event.target.closest('a.filter_item');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (link.href !== location.href) history.pushState(null, '', link.href);
    applyFilter();
  });
  window.addEventListener('popstate', applyFilter);
}
