// Only the visual copy changes. The final values and the superscript
// plus signs stay in the document at their original size throughout.
export function mountNumbers(reduced,control){
  const list=document.querySelector('.studio .metrics');
  if(!list||!('IntersectionObserver' in window))return;
  const stop=()=>reduced.matches||control.hasAttribute('data-frozen')||document.hidden;
  const active=new Set();
  const forced=matchMedia('(forced-colors: active)');
  function finish(){
    for(const complete of active)complete();
  }
  function start(term,delay){
    const node=term.firstChild;
    if(node?.nodeType!==Node.TEXT_NODE||!/^\d+$/.test(node.data))return;
    const text=node.data;
    const ink=getComputedStyle(term).color;
    const box=document.createElement('b'),copy=document.createElement('i');
    box.style.cssText='position:relative;font:inherit;display:inline-block;color:transparent';
    copy.style.cssText='position:absolute;inset:0;display:flex;overflow:hidden;font:inherit;pointer-events:none;mask-image:linear-gradient(transparent,#000 16%,#000 84%,transparent)';
    copy.style.color=ink;
    copy.setAttribute('aria-hidden','true');
    const slots=Array.from(text,(digit,index)=>{
      const reel=document.createElement('i');
      reel.style.cssText='display:block;flex:1 1 0;min-width:0;height:100%;text-align:left;white-space:pre;font:inherit';
      // One continuous strip per digit. Even the fastest wheel makes at
      // most one turn, independent of the magnitude of the original value.
      const end=Number(digit)||10;
      reel.textContent=Array.from({length:end+1},(_,i)=>i===0&&index===0?' ':String(i%10)).join('\n');
      copy.append(reel);
      return {reel,end,offset:index*53,duration:380+end*58};
    });
    node.replaceWith(box);box.append(node,copy);
    let frame;
    const complete=()=>{
      cancelAnimationFrame(frame);
      box.replaceWith(node);
      active.delete(complete);
    };
    active.add(complete);
    const launch=performance.now()+delay;
    function tick(now){
      if(stop()){complete();return}
      let running=false;
      for(const {reel,end,offset,duration} of slots){
        const t=Math.min(1,Math.max(0,(now-launch-offset)/duration));
        const u=t*t*(3-2*t);
        reel.style.transform='translate3d(0,'+(-100*end*u)+'%,0)';
        if(t<1)running=true;
      }
      if(!running){complete();return}
      frame=requestAnimationFrame(tick);
    }
    tick(performance.now());
  }
  const watch=new IntersectionObserver(entries=>{
    let delay=0;
    for(const entry of entries){
      if(!entry.isIntersecting||entry.intersectionRatio<.24)continue;
      watch.unobserve(entry.target);
      if(!stop()&&!forced.matches)start(entry.target,delay);
      delay+=85;
    }
  },{threshold:[0,.24]});
  list.querySelectorAll('dt').forEach(term=>watch.observe(term));
  reduced.addEventListener('change',finish);
  forced.addEventListener('change',finish);
  control.addEventListener('click',finish);
  document.addEventListener('visibilitychange',finish);
  window.addEventListener('beforeprint',finish);
}
