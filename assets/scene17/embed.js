import {createAssemblyFragmentHero} from './griddler-variants.js?v=card-grid';
import {JOIN_END, createSmoothFragmentHero} from './mobile-cycle.js?v=single-pass';

const preference=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width:760px), (hover:none) and (pointer:coarse)');
for(const stage of document.querySelectorAll('[data-wa17]'))attach(stage);

function attach(stage) {
  const input={type:'',active:false,assembled:false};
  let renderer,gen=0,raf=0,deadline=0,observed=!('IntersectionObserver' in window);
  let mode='manual',paused=false,openingPass=true;
  let pointerId=null,startX=0,startY=0,last=0,time=0;
  let accumulated=0,runningSince=null;
  const live=()=>observed&&!document.hidden;
  function suspend(){
    if(raf)cancelAnimationFrame(raf);raf=0;last=0;
    clearTimeout(deadline);deadline=0;
    if(runningSince!==null){accumulated+=performance.now()-runningSince;runningSince=null;}
  }
  function schedule(){
    if(!renderer||!live())return;
    if(mode==='loop'){
      if(paused)renderer.frame(accumulated);
      else if(!raf&&!deadline)raf=requestAnimationFrame(loop);
    }else if(!raf)raf=requestAnimationFrame(draw);
  }
  function loop(now){
    raf=0;
    if(mode!=='loop'||!renderer||!live()||paused)return;
    if(runningSince===null)runningSince=now;
    const elapsed=accumulated+now-runningSince;
    if(openingPass && elapsed>=JOIN_END){
      suspend();
      accumulated=JOIN_END;
      paused=true;
      openingPass=false;
      renderer.frame(accumulated);
      controls();
      return;
    }
    const wait=renderer.frame(elapsed);
    // No animation frames are needed while the mark holds a fixed pose.
    if(wait>1000/60)deadline=setTimeout(()=>{deadline=0;schedule();},wait-1000/60);
    else schedule();
  }
  function draw(now){
    raf=0;
    if(!renderer||!live()||mode==='loop')return;
    const dt=last?Math.min(.075,(now-last)/1000):0;
    last=now;time+=dt;renderer.frame(time,dt,input);
    if(renderer.needsFrame())schedule();else last=0;
  }
  function resize(){
    if(!renderer)return;
    const rect=stage.getBoundingClientRect();renderer.resize(rect.width,rect.height);
    // Wake a held pose after resizing; schedule still respects visibility.
    if(mode==='loop'&&deadline){clearTimeout(deadline);deadline=0;}
    schedule();
  }
  function controls(){
    stage.dataset.wa17Mode=mode;
    const loop=mode==='loop';
    if(loop){
      stage.toggleAttribute('data-wa17-paused',paused);
      stage.removeAttribute('aria-pressed');
      stage.setAttribute('aria-label',paused?'Продолжить анимацию знака':'Приостановить анимацию знака');
    }else{
      stage.removeAttribute('data-wa17-paused');
      stage.setAttribute('aria-pressed',String(input.assembled));
      const action=input.assembled?'Разобрать знак':'Собрать знак';
      stage.setAttribute('aria-label',action+' Веб Анатомии');
    }
  }
  function activate(){
    if(!renderer)return;
    if(mode==='loop'){suspend();openingPass=false;paused=!paused;}
    else input.assembled=!input.assembled;
    controls();schedule();
  }
  function pointer(e){
    if(mode==='loop')return;
    input.type=e.pointerType;input.active=true;schedule();
  }
  stage.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')pointer(e)});
  stage.addEventListener('pointerleave',()=>{if(pointerId===null){input.active=false;schedule()}});
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0||pointerId!==null)return;
    pointerId=e.pointerId;startX=e.clientX;startY=e.clientY;
    stage.setPointerCapture?.(pointerId);pointer(e);
  });
  stage.addEventListener('pointermove',e=>{if(pointerId===null||pointerId===e.pointerId)pointer(e)});
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    stage.addEventListener(type,e=>{
      if(pointerId!==e.pointerId)return;pointerId=null;
      const r=stage.getBoundingClientRect();
      input.active=mode!=='loop'&&e.pointerType==='mouse'&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
      if(type==='pointerup'&&Math.hypot(e.clientX-startX,e.clientY-startY)<12)activate();else schedule();
    });
  }
  stage.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)activate();}
    else if(e.key==='Escape'){
      if(mode==='loop'&&!paused)activate();
      else if(mode!=='loop'&&input.assembled)activate();
    }
  });
  stage.addEventListener('click',e=>{if(!e.isTrusted||e.detail===0)activate()});
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize',resize,{passive:true});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    observed=entry.isIntersecting; if(!live())suspend();else schedule();
  }).observe(stage);
  document.addEventListener('visibilitychange',()=>{if(!live())suspend();else schedule()});
  preference.addEventListener?.('change',init);mobile.addEventListener?.('change',init);
  async function init(){
    const generation=++gen;suspend();renderer?.dispose();renderer=undefined;
    stage.removeAttribute('data-wa17-ready');accumulated=0;time=0;paused=false;openingPass=true;
    input.active=false;input.assembled=false;
    mode=mobile.matches&&!preference.matches?'loop':'manual';
    try{
      const next=mode==='loop'?createSmoothFragmentHero({el:stage,edgeFit:stage.dataset.wa17Fit==='full'}):
        await createAssemblyFragmentHero({el:stage,edgeFit:stage.dataset.wa17Fit==='full',reduced:preference.matches,theme:'light'});
      if(generation!==gen)return next.dispose();
      renderer=next;controls();
      const rect=stage.getBoundingClientRect();renderer.resize(rect.width,rect.height);
      if(mode==='loop')renderer.frame(0);else renderer.frame(0,0,input);
      stage.dataset.wa17Ready='';schedule();
    }catch{/* Keep the exact static SVG if Canvas is unavailable. */}
  }
  init();
}
