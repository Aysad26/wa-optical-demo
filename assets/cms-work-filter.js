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
const selectedTag = new URLSearchParams(location.search).get('tag');
if (Object.hasOwn(cmsWorkTags, selectedTag)) {
  for (const link of document.querySelectorAll('.filter_item')) {
    const active = new URL(link.href).searchParams.get('tag') === selectedTag;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const visible = new Set(cmsWorkTags[selectedTag]);
  for (const card of document.querySelectorAll('[data-work-path]')) {
    const tags = card.dataset.workTags;
    card.hidden = tags ? !tags.split(/\s+/).includes(selectedTag) : !visible.has(card.dataset.workPath);
  }
}
