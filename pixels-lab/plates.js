import {dataGlobe} from './sphere.js';
import {knot} from './ribbon.js';

const {min,max,sin,cos,abs}=Math;
const clamp=x=>max(0,min(x,1));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const coal='#111416',lime='#caff32',paper='#e8eae5';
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

export async function getPlate(kind){
  if(kind==='development')return dataGlobe();
  if(kind==='design')return knot();
  if(kind==='support'){
    const sheet=await prepareHands();
    return sheet?contact.bind(null,sheet):null;
  }
  if(kind==='gov'||kind==='crm'){
    // Only construct the geometry here when a worker is unavailable.
    const create=kind==='gov'?(await import('./civic.js')).civic:(await import('./cumulus.js?v=bits')).cumulus;
    let draw;
    return (...args)=>(draw??=create())(...args);
  }
}
