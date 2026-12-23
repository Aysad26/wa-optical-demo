// Five scroll-driven prints. Each plate has a fixed frame; the title and
// destination are separate HTML so the illustration never carries navigation.
import {MARK_OUTLINES} from '../assets/scene17/study-kit.js';

const {PI,sin,cos,abs,min,max}=Math;
const clamp=x=>max(0,min(x,1));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const coal='#131514',white='#f7f8f5',lime='#caff32',paper='#e8eae5';
const type='900 200px PixelPoster';
const loaded=document.fonts.load(type,'ДИЗАЙН24').then(x=>x.length>0,()=>false);

function path(g,pts){
  g.beginPath();
  for(const [x,y] of pts)g.lineTo(x,y);
  g.closePath();
}
function paint(g,w,h,color){
  g.fillStyle=color;g.fillRect(0,0,w,h);
}

// The angle brackets are the two actual outer contours of the studio mark.
function development(g,w,h,p,hover,x,y) {
  paint(g,w,h,coal);
  const phase=(p-.5)*2.6+hover*(x-.5)*1.3;
  const amount=sin(phase);
  const z=min(w/110,h/74);
  g.save();g.translate(w*.5,h*.5);
  for(let i=25;i>=0;i--){
    const t=i/25, scale=z*(1-t*(.68-.18*cos(phase*2.1)));
    const dx=t*(w*.19*amount),dy=t*h*(.11*cos(phase*1.85)+hover*(y-.5)*.32);
    g.save();
    g.translate(dx,dy);
    g.rotate(t*(.18+.56*amount));
    g.scale(scale,scale);
    g.lineWidth=(i===0?2.4:1.26)/scale;
    g.strokeStyle=white;
    g.globalAlpha=1-t*.75;
    for(const shape of MARK_OUTLINES.slice(0,2)){
      path(g,shape.map(([a,b])=>[a-41.5,b-28.5]));
      g.stroke();
    }
    g.restore();
  }
  // Slash travels through the two converging stacks.
  g.save();
  g.rotate(amount*.23);
  g.scale(z,z);
  const shift=amount*3;
  g.fillStyle=lime;
  path(g,[[4+shift,-28.5],[11+shift,-28.5],[-4+shift,28.5],[-11+shift,28.5]]);
  g.fill();
  g.restore();g.restore();
}

function letter(g,character,x,y,w,h){
  const m=g.measureText(character);
  const gw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
  const gh=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
  g.save();g.translate(x,y);g.scale(w/gw,h/gh);
  g.fillText(character,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
  g.restore();
}

// Typeset in two rows. Opposing widths must sum to the full plate; every
// letter grows into space lent by its neighbours, including the breve on Й.
function design(g,w,h,p,hover,x,y){
  paint(g,w,h,lime);
  g.fillStyle=coal;g.font=type;
  const phase=(p-.43)*PI*2.4+hover*(x-.4)*2.8;
  const split=h*(.5+.19*sin(phase)+(y-.5)*hover*.19);
  const gap=w*.014,edge=w*.045,top=h*.062;
  for(let row=0;row<2;row++){
    const sizes=[0,1,2].map(i=>1+.48*cos(phase+2*PI*i/3+row*2.45));
    let start=edge;
    for(let i=0;i<3;i++){
      const width=(w-2*edge-2*gap)*sizes[i]/3;
      const height=row?h-top-split-gap*.5:split-top-gap*.5;
      letter(g,(row?'АЙН':'ДИЗ')[i],start,row?split+gap*.5:top,width,height);
      start+=width+gap;
    }
  }
}

function prepareHands(){
  const sheet=document.createElement('canvas');
  const drawing=sheet.getContext('2d',{willReadFrequently:true});
  const source=new Image();
  source.src='../assets/optical-services/foreground/support-contact.svg';
  return source.decode().then(()=>{
    if(!drawing)return null;
    sheet.width=1440;sheet.height=1080;
    drawing.drawImage(source,0,0,1440,1080);
    const image=drawing.getImageData(0,0,1440,1080), ink=image.data;
    for(let i=0;i<ink.length;i+=4){
      const tone=min(242,max(16,(ink[i]*.55+ink[i+1]*.45)*1.14-10));
      ink[i]=tone;ink[i+1]=tone+1;ink[i+2]=tone;
    }
    drawing.putImageData(image,0,0);
    return sheet;
  }).catch(()=>null);
}

// Project differently sized raster cells onto the original engraving.
// Draw from a cached sheet instead of re-rasterising its paths on every scroll.
function support(sheet,g,w,h,p,hover,x){
  paint(g,w,h,paper);
  const gap=(1-ease(p*2.1))*w*.105-w*.018*hover;
  const k=max(w/1440,h/1080);
  const width=1440*k,height=1080*k;
  for(let i=0;i<2;i++){
    g.drawImage(sheet,720*i,0,720,1080,w/2+(i-1)*width/2+(i?gap:-gap),(h-height)/2,width/2,height);
  }
  const pivot=w*(p*1.75-.38+hover*(x-p)*.65);
  const size=w/13;
  g.imageSmoothingEnabled=false;
  for(let j=0;j*size<h;j++)for(let i=0;i<13;i++){
    const d=abs(pivot-i*size+sin(j*4.41)*size*.95);
    if(d>size*1.96)continue;
    const left=i*size,top=j*size;
    const layer=left<w/2?-gap:gap;
    const units=d<size?6:13;
    g.fillStyle=paper;
    g.fillRect(left,top,size+.35,size+.35);
    const step=size/units;
    for(let u=0;u<units;u++)for(let v=0;v<units;v++){
      const a=left+u*step,b=top+v*step;
      g.drawImage(sheet,(a+step*.5-layer+(width-w)/2)/k,(b+step*.5+(height-h)/2)/k,1,1,a,b,step+.25,step+.25);
    }
  }
  g.imageSmoothingEnabled=true;
}

// Orthographic projection of a colonnade. The front-to-back slats
// change their spacing and angle as a single building turns in the light.
function government(g,w,h,p,hover,x,y){
  paint(g,w,h,coal);
  const q=sin((p-.43)*3.7+hover*(x-.5)*1.1);
  const angle=.51+.31*q;
  const z=min(w/604,h/515);
  g.save();g.translate(w*.5,h*.5);g.scale(z,z);
  const dx=sin(angle),dz=cos(angle);
  const project=([a,b,c])=>[a*dz+c*dx,b+(a*dx-c*dz)*(.38+.16*hover*(y-.5))];
  const face=(pts,fill)=>{
    path(g,pts.map(project));
    g.fillStyle=fill;g.fill();
    g.strokeStyle=coal;g.lineWidth=1.05;g.stroke();
  };
  const block=(l,r,top,bottom,f,b,front,side,roof)=>{
    face([[r,top,f],[r,bottom,f],[r,bottom,b],[r,top,b]],side);
    face([[l,top,f],[r,top,f],[r,bottom,f],[l,bottom,f]],front);
    face([[l,top,f],[r,top,f],[r,top,b],[l,top,b]],roof);
  };
  const deck=(width,depth,level,thickness)=>{
    block(-width,width,level,level+thickness,-depth,depth,white,'#858982','#ced2cc');
  };
  for(let j=2;j>=0;j--)deck(196+j*13,137+j*13,94+j*12,9);
  block(-152,152,-67,94,-72,72,'#3b403e','#252928','#888');
  for(let j=0;j<9;j++){
    const v=105-j*26;
    block(152,178,-67,94,v-5,v+5,'#c7cac8','#878c87','#aaa');
  }
  const spread=1-ease(p*2.6);
  for(let i=0;i<14;i++){
    const u=(i-6.5)*26;
    const b=.5+.5*cos(i*.56-q*3.5);
    const rise=spread*(42+61*b);
    block(u-7,u+7,-67+rise,94,-113-18*b,-72,white,'#858982','#ced2cc');
  }
  deck(189,136,-83-18*spread,16);
  deck(197,141,-102-32*spread,9);
  const roofY=-126-51*spread;
  deck(156,104,roofY,20);
  for(let i=-12;i<=12;i++){
    const u=i*11.7;
    const ends=[[u,roofY,-92],[u,roofY,92]].map(project);
    g.beginPath();g.moveTo(...ends[0]);g.lineTo(...ends[1]);
    g.lineWidth=1.3;g.strokeStyle='#555854';g.stroke();
  }
  g.restore();
}

function crm(g,w,h,p,hover,x,y){
  paint(g,w,h,paper);
  g.font=type;
  const phase=(p-.5)*4.7+hover*(x-.5)*2.4;
  const seam=w*(.48+.09*cos(phase+1));
  const pitch=h/24;
  for(let i=0;i<24;i++){
    const t=(i+.5)/24;
    const offset=sin(9*t-phase*1.85)*(.032+.042*abs(sin(phase)))*w;
    const ratio=g.canvas.height/h;
    const y0=Math.round(i*pitch*ratio)/ratio,y1=Math.round((i+1)*pitch*ratio)/ratio;
    g.save();g.beginPath();g.rect(0,y0,w,y1-y0);g.clip();
    g.translate(offset,0);
    g.fillStyle=coal;
    letter(g,'2',w*.082,.122*h,seam-.085*w,.756*h);
    letter(g,'4',seam+.014*w,.122*h,.902*w-seam,.756*h);
    g.restore();
  }
}

export async function getPlate(kind) {
  if(kind==='support'){
    const sheet=await prepareHands();
    return sheet?support.bind(null,sheet):null;
  }
  if((kind==='design'||kind==='crm')&&!await loaded)return null;
  return {development,design,gov:government,crm}[kind];
}
