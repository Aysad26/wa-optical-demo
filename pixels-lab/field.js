// Pixels II. A moving fold lights the page, while local printing sequences
// pass through the individual squares on a slower, independent cycle.
const {min,max,round,floor,ceil,abs,sin,cos}=Math;
const clamp=v=>max(0,min(1,v));
const ease=v=>{const x=clamp(v);return x*x*(3-2*x)};
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];

function noise(x,y) {
  let n=Math.imul(x+9,374761393)+Math.imul(y+13,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

// A coarse map in page coordinates keeps the type and client marks on clear
// paper. Read the text lines only after layout changes, never per frame.
function paperMap(width,height,cols,unit) {
  const rows=ceil(height/unit)+3;
  const paper=new Float32Array(cols*rows).fill(1);
  const y0=window.scrollY;
  function reserve(r,margin,level){
    if(!r.width||!r.height||r.right<=0||r.left>=width)return;
    const edge=margin/unit;
    const l=(r.left-4)/unit,rgt=(r.right+4)/unit;
    const t=(y0+r.top-4)/unit,b=(y0+r.bottom+4)/unit;
    const stopX=min(cols,ceil(rgt+edge)), stopY=min(rows,ceil(b+edge));
    for(let j=max(0,floor(t-edge));j<stopY;j++){
      const dy=max(t-j,0,j-b);
      for(let i=max(0,floor(l-edge));i<stopX;i++){
        const dx=max(l-i,0,i-rgt);
        const f=level+(1-level)*ease((dx*dx+dy*dy)/(edge*edge));
        const index=j*cols+i;
        paper[index]=min(paper[index],f);
      }
    }
  }
  const range=document.createRange();
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  const gap=width<760?24:42;
  while(walker.nextNode()){
    const text=walker.currentNode;
    if(!text.nodeValue.trim()||text.parentElement.closest('script,style,[aria-hidden="true"],.visually-hidden,.skip-link,.enquiry'))continue;
    range.selectNodeContents(text);
    for(const line of range.getClientRects())reserve(line,gap,.095);
  }
  for(const image of document.querySelectorAll('.brand,.partner-marks img,.cert-mark img,.channel-icon,.menu-mark,.atlas-chip')){
    reserve(image.getBoundingClientRect(),gap,.12);
  }
  return paper;
}

// Square plates are printed at four pitches. Within a plate there are
// smaller checks, offset rows or a fine straight screen. All stay in phase.
function makePlate(ctx,W,H,cols,unit,pixelRatio,narrow){
  const page=ctx.createImageData(W,H);
  const ink=new Uint32Array(page.data.buffer);
  const target=(narrow?34:48)*pixelRatio;
  const side=max(24,round(target/12)*12);
  const capacity=(ceil(W/2)+2)*(ceil(H/2)+2);
  const pixels=new Uint32Array(capacity),cells=new Uint32Array(capacity);
  const fx=new Float32Array(capacity),fy=new Float32Array(capacity);
  const delays=new Uint8Array(capacity),ranks=new Uint8Array(capacity);
  const pulse=new Float32Array(256),turn=new Float32Array(128);
  const size=new Uint8Array(capacity),gate=new Float32Array(capacity),gain=new Float32Array(capacity);
  let count=0;
  for(let top=0;top<H;top+=side)for(let left=0;left<W;left+=side){
    const i=left/side,j=top/side,s=noise(i,j);
    const pitch=s<.37?2.05:s<.72?2.92:s<.93?4:5.8;
    const step=max(2,round(pitch*(narrow ? .8:1)*pixelRatio));
    const n=max(1,round(side/step)),stride=side/n;
    const dot=max(1,round(stride*(s<.37 ? .53 : s<.93 ? .57 : .5)));
    const style=noise(j,i+81),contrast=.68+.32*noise(i+4,j+5);
    const start=i*15-j*11+25*sin(j*.56+i*.4)+noise(j+25,i)*45;
    const angle=noise(i+18,j+26)*6.28;
    const slopeX=cos(angle)*39/n,slopeY=sin(angle)*39/n;
    for(let row=0;row<n;row++)for(let col=0;col<n;col++){
      const x=left+floor((col+.5)*stride-dot*.5);
      const y=top+floor((row+.5)*stride-dot*.5);
      if(x+dot>W||y+dot>H)continue;
      const u=(x+dot*.5)/(pixelRatio*unit),v=(y+dot*.5)/(pixelRatio*unit);
      const check=bayer[(row%4)*4+(col%4)]/16;
      const cut=style<.25?(row%2)*.54+.37*check:style<.43?((row+col)%2)*.52+.34*check:check;
      pixels[count]=y*W+x;
      cells[count]=floor(v)*cols+floor(u);
      fx[count]=u-floor(u);fy[count]=v-floor(v);
      gate[count]=cut*.40;gain[count]=contrast;
      // Four interleaved sets of neighbours. Stagger the order in every
      // small block, so the entire screen never flashes at once.
      const rank=((row&1)*2+(col&1)+floor(4*noise(i*32+(col>>1),j*32+(row>>1))))&3;
      ranks[count]=rank*32;
      delays[count]=round(start+col*slopeX+row*slopeY+noise(col,row)*8)&255;
      size[count]=dot;
      count++;
    }
  }
  // Write only the inked squares. Interpolation lets a crest travel smoothly
  // across several neighbouring screens without frame-to-frame noise.
  return (values,clock)=>{
    // A softly stepped chase. Cache both envelopes once per frame.
    for(let k=0;k<256;k++){
      const d=abs((clock*44+256-k)%256-128);
      pulse[k]=ease((70-d)/44);
    }
    for(let k=0;k<128;k++){
      const d=abs((clock*99+128-k)%128-64);
      turn[k]=ease((30-d)/16)-.38*ease((d-30)/16);
    }
    ink.fill(0);
    for(let k=0;k<count;k++){
      const i=cells[k],a=fx[k],b=fy[k];
      const v0=values[i]+a*(values[i+1]-values[i]);
      const v1=values[i+cols]+a*(values[i+cols+1]-values[i+cols]);
      const value=v0+b*(v1-v0);
      if(value<.018)continue;
      const lag=delays[k];
      const pick=clock===null?0:pulse[lag]*turn[(ranks[k]+3*lag)&127];
      const amount=value-gate[k]+pick*.31;
      if(amount<=0)continue;
      const alpha=round(min(1,amount*3.5)*gain[k]*value*95*(1+1.18*pick));
      if(alpha<1)continue;
      const color=(min(alpha,105)<<24)|0x302b27;
      let at=pixels[k];
      const length=size[k];
      for(let row=0;row<length;row++,at+=W){
        for(let x=0;x<length;x++)ink[at+x]=color;
      }
    }
    ctx.putImageData(page,0,0);
  };
}

// Several asymmetric folds share the same printing screen. Scrolling
// shifts the phase continuously, so the next section gets a different crop.
function expose(field,cols,rows,unit,w,h,paper,top,clock,mouse){
  const t=clock*.285, path=top/min(1050,max(680,h))*.32;
  const phase=t+path;
  const narrow=w<761;
  const length=min(1070,max(630,h));
  const fade=1-.20*ease(top/length);
  const yIndex=top/unit,rowIndex=floor(yIndex),dy=yIndex-rowIndex;
  const uScale=min(1.42,max(.7,w/1290));
  for(let i=0;i<cols;i++){
    const x=i*unit/w;
    const u=(x-.66)*uScale+.66;
    const waist=(narrow ? .67:.51)+.19*(.56-x)+.125*sin(9.2*u+.72*phase)-.071*cos(14*u-.83*phase);
    const crest=.031*sin(23*u+.71*phase);
    const ripple=.065*cos(10.2*u-1.23*phase);
    const dx=(x-mouse.x)*w/length;
    for(let j=0;j<rows;j++){
      const k=j*cols+i;
      const l=rowIndex*cols+k;
      const mask=(paper[l]??1)*(1-dy)+(paper[l+cols]??1)*dy;
      if(mask<.11){field[k]=0;continue}
      const y=j*unit/length;
      const lens=mouse.power*max(0,1-12*(dx*dx+(y-mouse.y*h/length)**2))**2;
      const v=y+.034*sin(phase*.75+u*8+5*y)+.42*lens*dx;
      const offset=v-waist+.074*sin(.93*phase+v*5-u*6);
      const d=offset+ripple*sin(offset*9+phase)+crest*cos(18*offset+t);
      const thread=.53+.23*cos(48*d+u*7-t)+.16*cos(103*d+u*16+t)+.09*sin(147*d-phase);
      const fold=clamp(1-abs(d)*3.95)*thread;
      const cross=clamp(1-abs(v-(narrow ? .18:.21)-.26*x-.14*sin(7*u-phase))*6.4);
      const trail=clamp(1-abs(v-.9+.16*cos(5.9*u+.9*phase)+ripple)*5.6);
      const silk=sin(80*v-14*u+6*sin(7*u+4*v+.4*phase)-.55*t);
      const edge=ease(abs(x-.5)*2);
      const light=.92*fold+(.32+.16*edge+.16*silk)*cross+
        (.38+.19*edge-.15*silk)*trail;
      field[k]=clamp(light+.09*lens)*mask*fade;
    }
  }
}

export function mountPaper(canvas,ctx,reduce){
  let w,h,cols,rows,unit,field,print,paper,request=0,previous=0,clock=0;
  let frozen=false,layout=true,force=true,tx=.5,ty=.5,power=0;
  const mouse={x:.5,y:.5,power:0};
  canvas.className='halftone page-grain';
  document.body.prepend(canvas);
  document.body.classList.add('full-grain');
  function measure(){
    const box=canvas.getBoundingClientRect();
    if(!box.width||!box.height)return;
    if(w!==box.width||h!==box.height){
      w=box.width;h=box.height;
      const ratio=min(devicePixelRatio||1,2,Math.sqrt(2150000/(w*h)));
      canvas.width=round(w*ratio);canvas.height=round(h*ratio);
      unit=w<760?5:7;
      cols=ceil(w/unit)+2;rows=ceil(h/unit)+2;
      field=new Float32Array(cols*rows);
      print=makePlate(ctx,canvas.width,canvas.height,cols,unit,ratio,w<760);
    }
    paper=paperMap(w,document.documentElement.scrollHeight,cols,unit);
    layout=false;
  }
  function schedule(){
    if(!request&&!document.hidden)request=requestAnimationFrame(frame);
  }
  function frame(now){
    request=0;
    if(document.hidden||(layout&&!canvas.getClientRects().length))return;
    const live=!reduce.matches&&!frozen;
    if(live)schedule();
    // A loaded image or an opened disclosure can change the height of the
    // document. Never re-sample the scroll position of a paused screen.
    if(!live&&print){
      const box=canvas.getBoundingClientRect();
      if(w===box.width&&h===box.height)return;
    }
    if(!force&&now-previous<1000/24-1)return;
    if(layout)measure();
    if(!print)return;
    const elapsed=live&&previous?min(.09,(now-previous)/1000):0;
    clock+=elapsed;
    const f=1-Math.exp(-elapsed*5.8);
    mouse.x+=(tx-mouse.x)*f;mouse.y+=(ty-mouse.y)*f;mouse.power+=(power-mouse.power)*f;
    expose(field,cols,rows,unit,w,h,paper,max(0,scrollY),reduce.matches?0:clock,
      reduce.matches?{x:0,y:0,power:0}:mouse);
    print(field,reduce.matches?null:clock);
    previous=now;force=false;
  }
  function sync(){
    if(request)cancelAnimationFrame(request);
    previous=request=0;force=true;
    schedule();
  }
  function resize(){
    layout=true;force=true;schedule();
  }
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);observer.observe(document.body);
  }
  window.addEventListener('resize',resize,{passive:true});
  document.fonts.ready.then(resize);
  document.addEventListener('toggle',resize,true);
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!w||frozen||reduce.matches)return;
    tx=e.clientX/w;ty=e.clientY/h;power=1;
  },{passive:true});
  document.addEventListener('pointerleave',()=>{power=0});
  reduce.addEventListener('change',sync);
  sync();
  return paused=>{
    frozen=paused;
    if(frozen&&print){cancelAnimationFrame(request);request=0;}
    else sync();
  };
}
