import {mountPaper} from './page-field.js';
import {createStudySurface,traceMark} from '../assets/scene17/study-kit.js';
import {tileMark} from '../assets/scene17/griddler.js';
import {heroMarkScale} from '../assets/scene17/hero-fit.js';
import {advanceAssembly,ASSEMBLY_PITCH_RATIO,ASSEMBLY_SOURCE_SCALE} from '../assets/scene17/assembly-motion.js';

const {sin,cos,abs,max,min,round}=Math;
const clamp=x=>min(1,max(0,x));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const hash=(x,y)=>((Math.imul(x+77,1431655819)^Math.imul(y+19,1764124319)^Math.imul(x*y,38120149))>>>0)/4294967296;

// All the patches sample one continuous moving fold. Only the printing
// process changes across tile boundaries. Never randomise between frames.
function makeScreen(w,h) {
  const n=w<550?11:16, side=w/n, patches=[];
  for(let j=0;j*side<h;j++) for(let i=0;i<n;i++){
    const seed=hash(i,j);
    const div=seed<.15?4:seed<.43?8:seed<.85?16:24;
    const step=side/div;
    const cells=[];
    for(let row=0;row<div;row++) for(let col=0;col<div;col++){
      const x=i*side+(col+.5)*step, y=j*side+(row+.5)*step;
      const u=x/w, v=y/h;
      const feather=ease(min(u,1-u)*12)*ease(min(v,1-v)*10);
      if(!feather)continue;
      cells.push({x,y,u,v,edge:feather,screen:(bayer[(row%4)*4+col%4]+.5)/16});
    }
    patches.push({cells,step,seed,contrast:.54+.46*hash(j+2,i+13)});
  }
  return patches;
}

function printFold(g,w,h,patches,time,travel,mouse){
  g.clearRect(0,0,w,h);
  g.fillStyle='#212632';
  const t=time*.52+travel*3.8;
  const tilt=.27+.055*sin(t*.92);
  for(const {cells,seed,step,contrast} of patches){
    for(const {x,y,u,v,edge,screen} of cells){
      const dx=u-mouse.x, dy=v-mouse.y;
      const lens=mouse.power*max(0,1-14*dx*dx-8*dy*dy)**2;
      const a=u+.09*dy*lens+.018*sin(10*v+t);
      const b=v-.24*dx*lens+.10*travel;
      const seam=.5+(.5-a)*.42+tilt*sin(7.8*a+t*.8+.2)*.65+.052*cos(a*15-t);
      const wave=b-seam;
      const bend=wave+.105*sin(10*a+6*wave-t)+.03*cos(21*b+t);
      const fold=cos(25*bend+4*a-t*.6);
      const ink=clamp(1-abs(bend)*3.72);
      const brush=clamp(1-abs(wave-.26*sin(6*a-2+t*.54))*8);
      const density=clamp((ink*(.61+.32*fold+.16*sin(60*bend-t))+.4*brush)*edge);
      if(density<.055)continue;
      const intensity=clamp((density*1.2-screen*.53)*2.6);
      if(intensity<=.01)continue;
      const size=step*(seed>.84 ? .93 : seed<.15 ? .66 : .78)*(.44+.56*ease(density));
      g.globalAlpha=(.52+.18*travel+.15*lens)*contrast*intensity*min(1,.49+6*(u-.53)**2+2.1*(v-.5)**2);
      g.fillRect(round(x-size/2),round(y-size/2),max(1,round(size)),max(1,round(size)));
    }
  }
  g.globalAlpha=1;
}

export function mountHero(stage,reduce){
  const grain=document.createElement('canvas');
  const dots=grain.getContext('2d');
  if(!dots)return;
  const surface=createStudySurface(stage);
  const {g,canvas}=surface;
  const button=stage.parentElement.querySelector('.grain-switch');
  grain.setAttribute('aria-hidden','true');
  grain.className='halftone';
  const local=new URLSearchParams(location.search).get('bg')==='hero';
  const paper=local?null:mountPaper(grain,dots,reduce);
  if(local)stage.prepend(grain);
  const mouse={x:.5,y:.5,power:0};
  let tx=.5,ty=.5,hover=false,lock=false,frozen=false,visible=false;
  let w,h,sw,sh,patches,dirty=true,request=0,previous=0,lastPrint=0,clock=0;
  let progress=0,velocity=0,lastPose='',inputAt=null;

  function stamp(join,scroll){
    const key=round(1000*join)+':'+round(500*scroll)+':'+w+':'+h;
    if(key===lastPose)return;
    lastPose=key;
    const scale=heroMarkScale(w,h)*(w<515 ? .89 : .865);
    const pitch=83*ASSEMBLY_PITCH_RATIO;
    const compression=.708+.292*join;
    g.clearRect(0,0,w,h);
    g.save();g.translate(w/2,h/2);g.scale(scale,scale);
    g.fillStyle='#101521';
    g.beginPath();
    if(join>.999) {
      g.scale(ASSEMBLY_SOURCE_SCALE,ASSEMBLY_SOURCE_SCALE);
      g.translate(-41.5,-28.5);
      traceMark(g);
    } else {
      tileMark(g,{source:ASSEMBLY_SOURCE_SCALE,sx:compression,sy:compression,pitch});
    }
    g.fill();
    g.restore();
    // A travelling screen erases the ink as the hero leaves the page.
    if(scroll>.25){
      const step=scale*pitch/12;
      g.save(); g.globalCompositeOperation='destination-out';
      const front=(scroll-.25)*1.86;
      for(let row=0; row*step<h;row++)for(let col=0;col*step<w;col++){
        const x=col*step,y=row*step;
        const amount=ease((front-(1-y/h)*.69-.21*x/w-.15*hash(col>>3,row>>3))*3);
        if(amount<=0)continue;
        const k=amount*(.66+.34*hash(col,row));
        const inset=(1-k)*step/2;
        g.fillRect(x+inset,y+inset,step*k,step*k);
      }
      g.restore();
    }
    canvas.dataset.phase=join>.999?'assembled':join<.001?'grid':'joining';
  }

  function schedule(){
    if(!request&&visible&&!document.hidden)request=requestAnimationFrame(draw);
  }
  function draw(now){
    request=0;
    if(!w||!h||!visible||document.hidden)return;
    const still=reduce.matches,dt=previous?min(.07,(now-previous)/1000):0;
    previous=now;
    const rect=stage.getBoundingClientRect();
    const distance=rect.height;
    // A browser may scroll to a newly focused control. Respect the user's
    // explicit pose there and ease back to the scroll track on movement.
    const joinAt=min(innerHeight*.20,rect.top+scrollY);
    const resume=inputAt===null?1:ease(abs(scrollY-inputAt)/(distance*.55));
    if(resume===1)inputAt=null;
    const scroll=still?0:resume*ease((joinAt-rect.top)/(joinAt+distance*.85));
    const target=lock||(!still&&hover)?1:0;
    if(still){progress=target;velocity=0;}
    else ({progress,velocity}=advanceAssembly(progress,velocity,target,dt));
    stamp(max(progress,ease(scroll*2.3)),scroll);

    if(local&&!frozen&&!still){
      clock+=dt;
      const follow=1-Math.exp(-8*dt);
      mouse.power+=((hover?1:0)-mouse.power)*follow;
      mouse.x+=(tx-mouse.x)*follow;mouse.y+=(ty-mouse.y)*follow;
    }
    if(local&&(dirty||(!still&&!frozen&&now-lastPrint>=1000/30-1))){
      printFold(dots,sw,sh,patches,still?0:clock,scroll,still?{x:0,y:0,power:0}:mouse);
      lastPrint=now;dirty=false;
    }
    if(!still&&((local&&!frozen)||progress!==target||velocity))schedule();
    else previous=0;
  }
  function resize(){
    const rect=stage.getBoundingClientRect();
    if(!rect.width)return;
    w=rect.width; h=rect.height;
    surface.resize(w,h);lastPose='';
    if(local){
      const r=grain.getBoundingClientRect();
      const ratio=min(devicePixelRatio||1,2,1440/r.width);
      sw=r.width;sh=r.height;
      grain.width=round(sw*ratio);grain.height=round(sh*ratio);
      dots.setTransform(grain.width/sw,0,0,grain.height/sh,0,0);
      patches=makeScreen(sw,sh);dirty=true;
    }
    if(!stage.hasAttribute('data-wa17-ready'))stamp(0,0);
    stage.setAttribute('data-wa17-ready','');
    schedule();
  }
  function controls(){
    stage.setAttribute('aria-pressed',String(lock));
    stage.setAttribute('aria-label',(lock?'Разобрать':'Собрать')+' знак Веб Анатомии');
    button.hidden=reduce.matches;
    button.toggleAttribute('data-frozen',frozen);
    button.title=frozen?'Продолжить движение фона':'Приостановить движение фона';
    button.setAttribute('aria-label',button.title);
    schedule();
  }
  function sync(){
    cancelAnimationFrame(request);request=previous=0;dirty=true;
    controls();
  }
  window.addEventListener('scroll',()=>{if((!local||frozen)&&!reduce.matches)schedule()},{passive:true});
  button.addEventListener('click',()=>{frozen=!frozen;paper?.(frozen);controls()});
  stage.addEventListener('focus',()=>{inputAt=scrollY;schedule()});
  stage.addEventListener('click',()=>{inputAt=scrollY;lock=!lock;controls()});
  stage.addEventListener('keydown',e=>{
    if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)stage.click()}
    if(e.key==='Escape'){inputAt=scrollY;lock=false;hover=false;controls()}
  });
  stage.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    if(local){
      const r=grain.getBoundingClientRect();
      tx=(e.clientX-r.left)/r.width;ty=(e.clientY-r.top)/r.height;
    }
    hover=true;schedule();
  });
  stage.addEventListener('pointerleave',()=>{hover=false;schedule()});
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;sync();
  }).observe(stage);
  else visible=true;
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize',resize,{passive:true});
  reduce.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  resize();controls();
}
