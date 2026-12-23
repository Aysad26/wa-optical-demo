import {dataGlobe} from './sphere.js';
import {knot} from './ribbon.js';

const {min,max,sin,cos,abs,floor,PI}=Math;
const clamp=x=>max(0,min(x,1));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const coal='#111416',white='#f5f6ef',lime='#caff32',paper='#e8eae5';
const type='900 200px PixelPoster';
function path(g,points){
  g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  g.closePath();
}
function paint(g,w,h,color){
  g.fillStyle=color;g.fillRect(0,0,w,h);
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


// Keep the original engraving clear at both fingertips. Split off a few
// moving, engraved strips across the wrists as the hands approach.
function contact(sheet,g,w,h,p,over,x,y){
  paint(g,w,h,paper);
  const a=1-ease(p*2.23);
  const gap=.104*w*a-w*.013*over;
  const k=max(w*1.038/1440,h/1080);
  const width=1440*k,height=1080*k;
  const mid=h/2;
  for(let side=0;side<2;side++){
    const dir=side?1:-1;
    const start=w/2+(side-1)*width/2+dir*gap;
    const top=(h-height)/2;
    const src=side*720;
    g.drawImage(sheet,src,0,720,1080,start,top,width/2,height);
    const depth=min(1,abs((x-side)*1.1));
    const phase=p*8.5+side*4+over*depth*2;
    const focus=h*(side?.74:.24)+h*(.11*sin(phase)+over*(y-.5)*.26);
    g.imageSmoothingEnabled=false;
    for(let n=0;n<19;n++){
      const r=sin(n*45.32+side*47);
      const py=focus+h*(((n*13)%19)/19-.5)*.46;
      const pw=w*(.10+.19*(.5+.5*r));
      const px=side?w-pw:0;
      const pitch=n%4===0?max(3,w/63):max(1.5,w/120);
      const ph=pitch*(n%3===0?2:1);
      const offset=w*(.04+.055*over)*cos(phase+n*1.3);
      for(let u=0;u<pw;u+=pitch){
        const A=src+(px+u-start-offset)/k;
        if(A>=src&&A<src+720)g.drawImage(sheet,A,(py-top)/k,1,1,px+u,py,pitch+.1,ph);
      }
    }
    g.imageSmoothingEnabled=true;
  }
  const center=mid-height*.022;
  const spark=w*(.014+.012*over+.006*cos(8*p));
  const unit=spark/4;
  g.save();g.translate(w*.5,center);
  for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){
    const d=i*i+j*j;
    if(d===0||d>64)continue;
    const wave=sin(6.9*i+13.7*j+p*11+over*3);
    if(wave<.12+d/90)continue;
    g.fillStyle=d<15?'#9dcc12':coal;
    g.globalAlpha=(1-d/70)*(.65+over*.35);
    g.fillRect(i*unit-unit/2,j*unit-unit/2,unit,unit);
  }
  g.globalAlpha=1;g.fillStyle=lime;
  g.fillRect(-spark*.55,-spark*.55,spark*1.1,spark*1.1);
  g.restore();
}

// Orthographic projection of a colonnade. The front-to-back slats
// change their spacing and angle as a single building turns in the light.
function government(g,w,h,p,hover,x,y){
  paint(g,w,h,coal);
  const q=sin((p-.43)*3.7+hover*(x-.5)*1.45);
  const angle=.56+.35*q;
  const z=min(w/632,h/534);
  g.save();g.translate(w*.5,h*.5);g.scale(z,z);
  const dx=sin(angle),dz=cos(angle);
  const project=([a,b,c])=>[a*dz+c*dx,b+(a*dx-c*dz)*(.38+.16*hover*(y-.5))];
  const gap=(.064+.14*hover)*w/z;
  const gate=((p*.92+.11)*(1-hover)+(.14+.72*x)*hover-.50)*w/z;
  const face=(pts,fill)=>{
    const contour=pts.map(project);
    path(g,contour);
    g.fillStyle=fill;g.fill();
    g.strokeStyle=coal;g.lineWidth=1.42;g.stroke();
    if(contour.every(pt=>pt[0]<gate-gap)||contour.every(pt=>pt[0]>gate+gap))return;
    // A moving section shows the model as a drafting plate.
    g.save();g.beginPath();g.rect(gate-gap,-300,2*gap,600);g.clip();
    path(g,contour);
    g.fillStyle='#141813';g.fill();
    g.lineWidth=1.35;g.strokeStyle=lime;g.stroke();
    g.restore();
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
    g.lineWidth=1.15;g.strokeStyle='#787e75';g.stroke();
    g.save();g.beginPath();g.rect(gate-gap,-300,2*gap,600);g.clip();
    g.beginPath();g.moveTo(...ends[0]);g.lineTo(...ends[1]);
    g.strokeStyle='#aed236';g.lineWidth=1;g.stroke();g.restore();
  }
  g.restore();
}


function letter(g,character,x,y,w,h){
  const m=g.measureText(character);
  const gw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
  const gh=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
  g.save();g.translate(x,y);g.scale(w/gw,h/gh);
  g.fillText(character,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
  g.restore();
}


// The still and moving cloud share one silhouette. The spacing of the
// sections changes with scroll and focus. The numerals stay on the front.
function cloudPrint(){
  const cloud=new Path2D(document.getElementById('bitrix-cloud').getAttribute('d'));
  return function draw(g,w,h,p,hover,x,y){
    paint(g,w,h,paper);
    const phase=(p-.47)*3.5+hover*(x-.5)*1.3;
    const depth=1+.17*sin(phase)+.22*hover;
    const dx=depth*(57+27*sin(phase)+hover*(x-.5)*60);
    const dy=depth*(75-16*sin(phase)+hover*(y-.5)*58);
    const slope=-.13+.10*sin(phase)+hover*(y-.5)*.14;
    const scale=min(w/734,h/537);
    g.save();g.translate(w/2,h/2);g.scale(scale,scale);
    g.transform(1,slope,0,1,0,15);
    g.font=type;
    for(let i=10;i>=0;i--){
      const z=i/10-.5;
      g.save();
      g.translate(z*dx,z*dy);
      g.fillStyle=i===5?lime:coal;
      g.strokeStyle=paper;
      g.lineWidth=3.3;
      g.fill(cloud);g.stroke(cloud);
      if(i===0){
        g.fillStyle=paper;
        letter(g,'2',-123,-45,114,124);
        letter(g,'4',-3,-45,130,124);
      }
      g.restore();
    }
    g.restore();
  };
}

export async function getPlate(kind){
  if(kind==='development')return dataGlobe();
  if(kind==='design')return knot();
  if(kind==='gov')return government;
  if(kind==='support'){
    const sheet=await prepareHands();
    return sheet?contact.bind(null,sheet):null;
  }
  if(kind==='crm'){
    const face=await document.fonts.load(type,'24').catch(()=>[]);
    return face.length?cloudPrint():null;
  }
}
