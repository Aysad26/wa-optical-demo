// Only reprint a small window of the live halftone. The logo and the
// content stay on their own layers; no screen grabs or pixel reads.
const {round,min,max,floor,sin}=Math;
function noise(i){
  let v=Math.imul(i^895129,1597334677);
  v=Math.imul(v^(v>>>15),2246822519);
  return ((v^(v>>>13))>>>0)/4294967296;
}

export function mountInterference(base,reduced,paused){
  if(!base)return ()=>{};
  const canvas=document.createElement('canvas');
  canvas.className='interference';
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:fixed;left:0;top:0;z-index:-1;pointer-events:none;contain:strict';
  base.after(canvas);
  const g=canvas.getContext('2d'),contrast=matchMedia('(forced-colors: active)');
  if(!g)return ()=>{};
  const mark=document.querySelector('.wa17-stage');
  let id=0,timer=0,ratio,W,H,vw,vh,step,scale,seed=0;
  let state=null,last=0,cy=0,serial=0,shield=[];
  const blocked=()=>reduced.matches||contrast.matches||document.hidden||paused();
  // Restrict displaced ink to the paper, including the spaces between links.
  function reserve(){
    shield=[];
    const range=document.createRange(),walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const text=walker.currentNode;
      if(!text.nodeValue.trim()||text.parentElement.closest('script,style,[aria-hidden="true"],.visually-hidden,.skip-link'))continue;
      range.selectNodeContents(text);
      shield.push(...range.getClientRects());
    }
    for(const box of document.querySelectorAll('.brand,.partner-marks,.cert-mark,.channel-icon,.menu-mark,.hero-kicker'))shield.push(box.getBoundingClientRect());
    cy=scrollY;
  }
  function fit(){
    vw=document.documentElement.clientWidth;vh=document.documentElement.clientHeight;
    scale=vw<760?.68:1;
    step=vw<760?3:4;
    W=min(vw,round(scale*520));H=min(vh,round(scale*240));ratio=min(devicePixelRatio||1,2);
    canvas.width=round(W*ratio);canvas.height=round(H*ratio);
    canvas.style.width=W+'px';canvas.style.height=H+'px';
    g.setTransform(ratio,0,0,ratio,0,0);
    g.imageSmoothingEnabled=false;
    reserve();
  }
  function plan(delay=4500+noise(serial)*2600){
    clearTimeout(timer);
    if(blocked())return;
    timer=setTimeout(()=>{
      const r=mark.getBoundingClientRect();
      const hero=r.bottom>vh*.24&&r.top<vh*.85;
      const a=serial++%4;
      const cx=hero?r.left+r.width*[.19,.83,.5,.2][a]:vw*[.09,.67,.91,.35][a];
      const top=hero?r.top+r.height*[.35,.58,.12,.74][a]:vh*[.67,.27,.50,.83][a];
      // Only the timer chooses where a short interruption appears.
      if(blocked()||!W)return;
      seed=(seed+317)%6173;
      state={x:cx,y:top,start:performance.now()};
      id=requestAnimationFrame(frame);
    },delay);
  }
  function frame(now){
    id=0;
    if(blocked()||!state)return;
    if(now-last<31){id=requestAnimationFrame(frame);return}
    last=now;
    const {x,y,start}=state;
    const age=max(0,now-start),duration=920;
    g.clearRect(0,0,W,H);
    if(age>duration){state=null;plan();return}
    id=requestAnimationFrame(frame);
    const progress=age/duration;
    const amp=.63*min(1,age/125)*(1-progress*progress*(3-2*progress));
    const left=min(vw-W,max(0,round(x-W*.5))),top=min(vh-H,max(0,round(y-H*.5)));
    canvas.style.transform='translate3d('+left+'px,'+top+'px,0)';
    const X=round((x-left)/step)*step,Y=round((y-top)/step)*step;
    const sx=base.width/vw,sy=base.height/(base.clientHeight||vh);
    const drift=sin(age*.007)*.3;
    const jump=age<210?1:age<360?-.39:.15;
    for(let i=0;i<21;i++){
      const index=seed+i*713;
      const n=noise(index),m=noise(index+1),side=i%2?1:-1;
      const band=step*(i%4===0?3:i%3===0?2:1);
      const width=step*(5+floor(22*noise(index+4)));
      const jumpX=round((n-.18)*8*jump*amp)*step;
      const off=round(side*(2+26*n)*(.7+drift*.4)*step);
      const px=X+off-floor(width/2)+jumpX,py=Y+round((m-.5)*16)*step;
      if(px>=W||px+width<0||py>=H||py+band<0)continue;
      g.globalAlpha=amp*.86;
      g.fillStyle='#fff';g.fillRect(px,py,width,band);
      g.drawImage(base,(left+px+off*.37)*sx,(top+py+side*14)*sy,width*sx,band*sy,px,py,width,band);
      const fade=amp*(.49+noise(index+7)*.51);
      const shape=i%5;
      const size=shape===0?step:shape===1?1:step-1;
      const count=round(width/step);
      for(let a=0;a<count;a++){
        const d=noise(index+65+a);
        if(d<.31)continue;
        g.fillStyle='#101521';
        g.globalAlpha=fade*(.10+.25*d);
        const x0=px+a*step,y0=py+(a%2)*floor(band*.43);
        if(shape===3)g.fillRect(x0,py,1,band+step);
        else if(shape===4)g.fillRect(x0,y0,step+1,1);
        else{
          g.fillRect(x0,y0,size,size);
          if(shape===1){g.fillRect(x0+1,y0+2,1,1);g.fillRect(x0+2,y0,1,1)}
        }
      }
    }
    g.globalAlpha=1;
    const delta=scrollY-cy;
    for(const r of shield){
      if(r.bottom-delta<top-6||r.top-delta>top+H+6||r.right<left-6||r.left>left+W+6)continue;
      g.clearRect(r.x-left-5,r.y-top-delta-5,r.width+10,r.height+10);
    }
  }
  function sync(){
    clearTimeout(timer);cancelAnimationFrame(id);id=0;state=null;
    if(reduced.matches||contrast.matches)g.clearRect(0,0,W,H);
    if(!blocked()){g.clearRect(0,0,W,H);plan(930)}
  }
  document.addEventListener('visibilitychange',sync);
  contrast.addEventListener('change',sync);
  reduced.addEventListener('change',sync);
  window.addEventListener('resize',fit,{passive:true});
  document.addEventListener('toggle',reserve,true);
  if('ResizeObserver' in window)new ResizeObserver(reserve).observe(document.body);
  document.fonts.ready.then(reserve);
  fit();sync();
  return sync;
}
