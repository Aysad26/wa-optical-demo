/* Ordinary links on the site; the workshop and individual services also allow explicit replays. */
(() => {
  const cards = [...document.querySelectorAll('[data-svc-motion]')];
  if (!cards.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const narrow = matchMedia('(max-width: 760px)');
  // Keep the existing timed artwork on touch; the griddler handles mouse interaction.
  const usesGrid = card => pointer.matches && card.hasAttribute('data-card-griddler');
  const duration = 3020; // Includes the initial anticipation and the final registered pose.
  const files = new Map(), states = new Map();
  let near, visible;

  function svg(url) {
    if (!files.has(url)) files.set(url,(async()=>{
      const response=await fetch(url);if(!response.ok)throw Error('poster');
      const node=new DOMParser().parseFromString(await response.text(),'image/svg+xml').documentElement;
      if(node.localName!=='svg')throw Error('poster');
      return node;
    })().catch(error=>{files.delete(url);throw error}));
    return files.get(url);
  }
  function prepare(card) {
    const s=states.get(card);
    if(reduced.matches || usesGrid(card) || !s.host)return Promise.resolve(false);
    if(s.host.firstElementChild)return Promise.resolve(true);
    if(s.preparing)return s.preparing;
    s.preparing=(async()=>{
      try{
        const node=document.importNode(await svg(s.host.dataset.artSrc),true);
        if(reduced.matches||usesGrid(card))return false;
        node.setAttribute('aria-hidden','true');node.setAttribute('focusable','false');
        if(/^\/assets\/(?:material-studies|optical-services)\//.test(s.host.dataset.artSrc)||card.closest('.atlas-cards'))node.setAttribute('preserveAspectRatio','xMidYMid slice');
        s.host.append(node);card.setAttribute('data-motion-ready','');near?.unobserve(s.visual);
        return true;
      }catch{return false}finally{s.preparing=null}
    })();
    return s.preparing;
  }
  function paint(card){
    const s=states.get(card);
    card.toggleAttribute('data-svc-active',card.hasAttribute('data-motion-ready')&&!usesGrid(card)&&!document.hidden&&!reduced.matches&&(s.manual ? s.play : s.play||s.hover||s.focus));
  }
  function cancel(card){
    const s=states.get(card);s.ticket++;clearTimeout(s.start);clearTimeout(s.end);
    s.play=false;paint(card);
  }
  async function playOnce(card){
    cancel(card);const s=states.get(card),ticket=s.ticket;
    if(!await prepare(card)||ticket!==s.ticket||reduced.matches||document.hidden)return;
    s.start=setTimeout(()=>{
      if(ticket!==s.ticket||document.hidden)return;
      s.play=true;paint(card);
      s.end=setTimeout(()=>{s.play=false;paint(card)},duration);
    },100);
  }
  async function wake(card){
    if(await prepare(card))requestAnimationFrame(()=>requestAnimationFrame(()=>paint(card)));
  }
  if('IntersectionObserver' in window){
    near=new IntersectionObserver(es=>{
      for(const e of es)if(e.isIntersecting)prepare(e.target.closest('[data-svc-motion]'));
    },{rootMargin:'260px 0px'});
    visible=new IntersectionObserver(es=>{
      for(const e of es){
        const c=e.target.closest('[data-svc-motion]'),s=states.get(c);
        if(!e.isIntersecting){s.hover=false;cancel(c);continue}
        if(usesGrid(c)||e.intersectionRatio<.52||s.manual||s.seen||reduced.matches||document.hidden||(!narrow.matches&&pointer.matches))continue;
        s.seen=true;playOnce(c);
      }
    },{threshold:[0,.52]});
  }
  for(const c of cards){
    const button=c.querySelector('[data-svc-play]'),host=c.querySelector('[data-art-src]'),visual=c.querySelector('.svc-visual')||c;
    const s={button,manual:!!button,host,visual,ticket:0,start:0,end:0,seen:false,play:false,hover:false,focus:false,preparing:null};
    states.set(c,s);near?.observe(visual);visible?.observe(visual);
    if(button){button.addEventListener('click',()=>playOnce(c));if(!near)prepare(c);continue}
    c.addEventListener('pointerenter',e=>{if(pointer.matches&&e.pointerType!=='touch'&&!reduced.matches){s.hover=true;wake(c)}});
    c.addEventListener('pointerleave',()=>{s.hover=false;paint(c)});
    c.addEventListener('focusin',e=>{s.focus=e.target.matches(':focus-visible');if(s.focus)wake(c)});
    c.addEventListener('focusout',e=>{if(!c.contains(e.relatedTarget)){s.focus=false;paint(c)}});
  }
  reduced.addEventListener?.('change',()=>{for(const [c,s] of states){cancel(c);if(!reduced.matches){near?.unobserve(s.visual);near?.observe(s.visual);if(!near&&s.button)prepare(c)}}});
  pointer.addEventListener?.('change',()=>{
    for(const [c,s] of states)if(c.hasAttribute('data-card-griddler')){
      cancel(c);near?.unobserve(s.visual);near?.observe(s.visual);
      visible?.unobserve(s.visual);visible?.observe(s.visual);
    }
  });
  document.addEventListener('visibilitychange',()=>{for(const [c,s] of states){if(document.hidden){s.hover=false;cancel(c)}else paint(c)}});
})();
