import {mountNumbers} from './numbers.js';
import {advanceAssembly} from '../assets/scene17/assembly-motion.js';
import {mountHero} from '../pixels/screen.js?v=page';
import {getPlate} from './plates.js?v=section';
import {mountInterference} from './interference.js?v=ambient';

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=x=>Math.min(1,Math.max(0,x));
const control=document.querySelector('.grain-switch');
const paused=()=>control.hasAttribute('data-frozen');
const tracks=new Map();
const visible=new Set();
let frame=0;
const schedule=()=>{
  if(!frame&&!document.hidden)frame=requestAnimationFrame(update);
};
const watch='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting)visible.add(entry.target);
    else visible.delete(entry.target);
  }
  schedule();
},{rootMargin:'120px 0px'}):null;
function track(el,render){
  tracks.set(el,render);
  if(watch)watch.observe(el);
  else visible.add(el);
  schedule();
}
function update(now){
  frame=0;
  if(document.hidden)return;
  const height=document.documentElement.clientHeight;
  const positions=Array.from(visible,el=>[el,el.getBoundingClientRect()]);
  for(const [el,rect] of positions){
    if(rect.height&&rect.width)tracks.get(el)(rect,height,now);
  }
}
// No worker is needed for the initial still, reduced motion or the
// engravings. In browsers without transferable bitmaps use the same draw
// functions at a lower cadence on the main thread.
let worker=null;
let parallel=typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&
  typeof OffscreenCanvas.prototype.transferToImageBitmap==='function';
const pending=new Map();
function fallback(){
  parallel=false;worker?.terminate();worker=null;
  pending.clear();schedule();
}
function render(kind,width,height,args,receive){
  if(!parallel)return false;
  if(pending.has(kind))return true;
  try{
    if(!worker){
      worker=new Worker(new URL('./render.js?v=section',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{
        if(data.unsupported){fallback();return}
        const done=pending.get(data.kind);
        pending.delete(data.kind);
        if(!document.hidden&&!paused()&&!reduced.matches)done?.(data.frame);
        data.frame.close();
      };
      worker.onerror=e=>{e.preventDefault();fallback()};
    }
    pending.set(kind,receive);
    worker.postMessage({kind,width,height,args});
    return true;
  }catch{
    fallback();return false;
  }
}

async function poster(link){
  const box=link.querySelector('.svc-visual');
  const kind=link.dataset.svcMotion;
  const cloud=kind==='crm';
  const model=cloud||kind==='gov';
  const kinetic=kind==='design'||kind==='development'||model;
  const art=await getPlate(kind);
  if(!art)return;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const g=canvas.getContext('2d',{alpha:false});
  if(!g)return;
  let x=.5,y=.5,tx=.5,ty=.5,hover=0,focus=false,over=false,previous=0,key='';
  let clock=0,lastDraw=0,frameWidth=0,frameHeight=0;
  let progress=0,velocity=0;
  function reveal(join){
    if(!canvas.isConnected){
      box.append(canvas);box.setAttribute('data-print-ready','');
    }
    if(cloud)canvas.dataset.phase=join>.999?'assembled':join<.001?'grid':'joining';
  }
  function aim(e){
    if(reduced.matches||paused())return;
    const r=box.getBoundingClientRect();
    tx=clamp((e.clientX-r.left)/r.width);
    ty=clamp((e.clientY-r.top)/r.height);
    over=true;schedule();
  }
  function release(){over=false;schedule()}
  link.addEventListener('pointermove',aim,{passive:true});
  link.addEventListener('pointerdown',aim,{passive:true});
  link.addEventListener('pointercancel',release);
  link.addEventListener('pointerleave',release);
  link.addEventListener('focus',()=>{focus=link.matches(':focus-visible');schedule()});
  link.addEventListener('blur',()=>{focus=false;schedule()});
  track(box,(r,vh,now)=>{
    const still=reduced.matches,freeze=paused()&&!still;
    const inFrame=r.top<vh-6&&r.bottom>6;
    // The WebP is a still frame of this very same scene, including the cuts.
    if(model&&still){
      canvas.remove();box.removeAttribute('data-print-ready');
      progress=velocity=clock=hover=previous=0;over=focus=false;key='';
      return;
    }
    if(model&&(!inFrame||freeze&&!canvas.isConnected))return;
    const elapsed=Math.min(72,now-previous);
    if(freeze&&r.width===frameWidth&&r.height===frameHeight)return;
    frameWidth=r.width;frameHeight=r.height;
    const loop=kinetic&&inFrame&&!still&&!freeze;
    if(loop){
      schedule();
      const fps=model?(parallel?24:15):parallel?(over||focus?30:24):18;
      if(previous&&now-lastDraw<1000/fps-1)return;
      if(previous&&now-previous<250)clock+=elapsed*.001;
    }
    lastDraw=now;
    previous=now;
    const follow=1-Math.exp(-elapsed/104);
    const goal=still||freeze?0:over||focus?1:0;
    hover=reduced.matches?0:hover+(goal-hover)*follow;
    x+=((over?tx:.83)-x)*follow;y+=((over?ty:.61)-y)*follow;
    if(Math.abs(hover-goal)>.002 || (goal && Math.abs(x-(over?tx:.83))+Math.abs(y-(over?ty:.61))>.002))schedule();
    if(Math.abs(hover-goal)<.002)hover=goal;
    const p=reduced.matches ? .5 : clamp((vh-r.top)/(vh+r.height));
    if(cloud&&!freeze){
      // Centre-screen crossing and focus use the hero's damped spring.
      // At rest keep a long pause between brief registrations.
      const beat=clock%10;
      const crossing=clamp(1-Math.abs(p-.50)*5.3);
      const smooth=crossing*crossing*(3-2*crossing);
      const target=goal||(beat>2.8&&beat<4.45)?1:smooth;
      ({progress,velocity}=advanceAssembly(progress,velocity,target,elapsed*.001));
    }
    // Cap software rasterisation on very dense displays.
    const pitch=kind==='gov'?Math.max(1.6,devicePixelRatio):kind==='design'||cloud?Math.max(1.23,devicePixelRatio):devicePixelRatio;
    const cap=kind==='gov'?405000:cloud?315000:kind==='design'?425000:kind==='development'?810000:1300000;
    const ratio=Math.min(pitch||1,2,Math.sqrt(cap/(r.width*r.height)));
    const width=Math.round(r.width*ratio),height=Math.round(r.height*ratio);
    const time=still?0:clock;
    const next=[width,height,time,Math.round(p*1200),Math.round(hover*250),Math.round(x*hover*300),Math.round(y*hover*300)].join(':');
    if(next===key)return;
    key=next;
    const sizeChanged=canvas.width!==width||canvas.height!==height;
    const join=progress;
    const args=[r.width,r.height,p,hover,x,y,time,join];
    if(loop&&(model||canvas.isConnected&&!sizeChanged)&&render(kind,width,height,args,bitmap=>{
      if(!visible.has(box)||frameWidth!==r.width||frameHeight!==r.height)return;
      if(sizeChanged){canvas.width=width;canvas.height=height}
      g.setTransform(1,0,0,1,0,0);
      g.drawImage(bitmap,0,0);
      reveal(join);
    }))return;
    if(sizeChanged){
      canvas.width=width;canvas.height=height;
    }
    g.setTransform(width/r.width,0,0,height/r.height,0,0);
    g.save();
    art(g,...args);
    g.restore();
    reveal(join);
  });
}

// Let headings settle even when the user stops scrolling in the middle
// of an entrance. Keep the original text and its kerning for the resting pose.
const headings='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const entry of entries){
    const el=entry.target;
    if(!entry.isIntersecting||reduced.matches||paused())continue;
    headings.unobserve(el);
    const label=el.textContent;
    const slices=['top','middle','bottom'].map(name=>{
      const span=document.createElement('span');
      span.className='print-slice '+name;
      span.textContent=label;
      span.setAttribute('aria-hidden','true');
      return span;
    });
    el.classList.add('in-register');
    el.append(...slices);
    const settle=()=>{slices.forEach(s=>s.remove());el.classList.remove('in-register')};
    slices[1].addEventListener('animationend',settle,{once:true});
    setTimeout(settle,720);
  }
},{threshold:.15}):null;
mountHero(document.querySelector('[data-wa17]'),reduced);
const pulse=mountInterference(document.querySelector('.page-grain'),reduced,paused);
function updateLabel(){
  const label=(paused()?'Продолжить':'Приостановить')+' анимацию фона и услуг';
  if(control.title!==label)control.title=label;
  if(control.getAttribute('aria-label')!==label)control.setAttribute('aria-label',label);
}
control.addEventListener('click',()=>{
  pulse();schedule();updateLabel();
});
new MutationObserver(updateLabel).observe(control,{attributes:true,attributeFilter:['title','aria-label']});
updateLabel();
mountNumbers(reduced,control);
document.querySelectorAll('#services .svc-card').forEach(poster);
document.querySelectorAll('main > .section > .section-head h2').forEach(el=>headings?.observe(el));
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',schedule,{passive:true});
window.addEventListener('pageshow',schedule);
document.addEventListener('visibilitychange',schedule);
reduced.addEventListener('change',schedule);
if('ResizeObserver' in window)new ResizeObserver(schedule).observe(document.body);
document.fonts.ready.then(schedule);
