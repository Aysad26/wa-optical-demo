import {ASSEMBLY_PITCH_RATIO,ASSEMBLY_SOURCE_SCALE} from '../assets/scene17/assembly-motion.js';

// Billows of different scales share a world-space light field. Each
// droplet keeps its position and illumination as the camera turns.
const {sin,cos,PI,abs,min,max,round,floor,sqrt,exp}=Math;
const tau=PI*2;
const clamp=x=>max(0,min(1,x));

function vapour(rand){
  const seed=[
    [-.74,.07,-.01,.178],[-.56,-.012,.054,.209],[-.41,-.12,-.12,.239],
    [-.15,-.125,-.1,.25],[.08,-.282,-.04,.318],[.28,-.16,.02,.269],
    [.57,-.042,-.01,.226],[.711,.058,0,.167],[.4,.095,.076,.198],
    [.17,.09,.02,.226],[-.125,.107,.08,.207],[-.43,.082,.026,.213],
    [-.29,.076,.215,.134],[.08,-.025,.21,.165],[.33,.108,.23,.13]
  ];
  const drops=[];
  let sample=0;
  function cluster(x,y,z,r,level){
    if(level===0){
      // Thin out the finest layer before sorting for mobile displays.
      if(y>.302||++sample%3===0)return;
      const u=round(130+119*(.837*x-.547*y));
      const v=round(100+119*(.193*x+.295*y+.936*z));
      const d=-.512*x-.785*y+.353*z;
      drops.push({x,y,z,r,cell:u+v*264,d});
      return;
    }
    for(let i=0;i<(level===1?6:8);i++){
      const a=tau*(i+rand()*.56)/8,h=2*rand()-1;
      const k=sqrt(1-h*h),len=r*(i?.54+rand()*.31:.16);
      const X=x+cos(a)*len*k,Y=y+sin(a)*len*k,Z=z+h*len;
      cluster(X,Y,Z,r*(i?.35+.18*rand():.76),level-1);
    }
  }
  for(const b of seed)cluster(...b,4);
  // Integrate optical depth from the sun towards the far side.
  drops.sort((a,b)=>b.d-a.d);
  const fog=new Float32Array(264*210);
  const count=drops.length,cloud=new Float32Array(count*6);
  let q=0;
  for(const {x,y,z,r,d,cell} of drops){
    const density=fog[cell]*.48+(fog[cell+1]+fog[cell-1]+fog[cell-264]+fog[cell+264])*.13;
    const energy=exp(-density*.46);
    cloud[q++]=x;cloud[q++]=y;cloud[q++]=z;
    cloud[q++]=r;
    cloud[q++]=clamp(.14+.84*energy+.11*d+.12*(rand()-.5));
    cloud[q++]=rand();
    const R=round(100*r)+1;
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const mass=1-(i*i+j*j)/(R*R);
      if(mass>0)fog[cell+j*264+i]+=.33*mass;
    }
  }
  return cloud;
}

// Narrow streams of pixels travel behind and across the lower cloud.
function stream(g,ox,oy,R,t,front){
  let s=1799;
  const random=()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296;
  const unit=R/185;
  for(let i=0;i<88;i++){
    const u=(i-43.5)/55;
    const r=random(),light=random()>.59;
    const x=ox+u*R;
    const tide=sin(u*9+t*.9)*.055;
    const wave=(.49+.28*random())*(1-u*u*.89)+tide;
    const offset=-.123+.183*random()-.048*cos(6*u);
    const n=2+floor(6*random());
    const phase=random()*3;
    const speed=.17+.24*random();
    const b=(r>.93?2.4:r>.78?1.65:r>.35?1.15:.78)*unit;
    const start=clamp((random()*.4+.26)+tide);
    const foreground=r>.56&&abs(u)<.71;
    g.fillStyle=light?'#beef27':'#14171a';
    for(let j=0;j<n;j++){
      const height=(random()<.78?b:unit*(5+18*random()));
      if(front!==foreground)continue;
      const a=(phase+speed*t+j/n)%1;
      const y=oy+R*(offset+a*wave);
      const strength=min(1,abs(a-start)*8,9*(1-a),a*9);
      g.globalAlpha=strength*min(1,front?1.8*a+.14:.63)*(a<start?.86:.73);
      g.fillRect(x,y,b,height);
    }
  }
  g.globalAlpha=1;
}

// Same fixed pitch and per-tile compression as the mark on the first screen.
// Only the destination clips the source. Neighbouring cells pick up a
// small overlap, then share their exact edges when the shape is joined.
function assemble(g,source,W,H,R,join){
  if(join>.999){g.drawImage(source,0,0);return}
  const ratio=.708+.292*join;
  const pitch=max(1,round(R*1.82*ASSEMBLY_PITCH_RATIO/ASSEMBLY_SOURCE_SCALE));
  const ox=round((W-pitch)/2),oy=round((H-pitch)/2);
  const pad=pitch*.5*(1/ratio-1);
  const inset=pitch*.014*(1-join);
  const src=pitch+2*pad;
  for(let y=oy%pitch-pitch;y<H;y+=pitch){
    for(let x=ox%pitch-pitch;x<W;x+=pitch){
      g.drawImage(source,x-pad,y-pad,src,src,x+inset,y+inset,pitch-2*inset,pitch-2*inset);
    }
  }
  // The two lime tiles disappear as the full cloud comes into register.
  g.save();
  g.globalCompositeOperation='multiply';
  g.globalAlpha=.91*(1-join);
  g.fillStyle='#caff32';
  const side=pitch-2*inset;
  g.fillRect(ox-2*pitch+inset,oy+inset,side,side);
  g.fillRect(ox+pitch+inset,oy-pitch+inset,side,side);
  g.restore();
}

export function cumulus(){
  let seed=3596;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const cloud=vapour(rand);
  const count=cloud.length/6,order=new Int32Array(count),heads=new Int32Array(96);
  const X=new Float32Array(count),Y=new Float32Array(count);
  const ink=new Uint32Array(256);
  for(let i=0;i<256;i++){
    const v=round(13+238*i/255);
    ink[i]=0xff000000|((v+3)<<16)|((v+4)<<8)|v;
  }
  let image,buf,luma,grain,W,H,layer;
  return function draw(g,w,h,p,hover,mx,my,t,join=0){
    if(W!==g.canvas.width||H!==g.canvas.height){
      W=g.canvas.width;H=g.canvas.height;
      const plate=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):document.createElement('canvas');
      plate.width=W;plate.height=H;layer=plate.getContext('2d');
      image=g.createImageData(W,H);buf=new Uint32Array(image.data.buffer);
      luma=new Float32Array(W*H);grain=new Float32Array(W*H);
      let s=966;
      for(let n=0;n<grain.length;n++)grain[n]=(s=Math.imul(s,16807)|0)/2147483648;
    }
    const scale=min(W*.462,H*.595);
    const ox=W*.5,oy=H*(.482+.012*sin(t*.72));
    const yaw=.19*sin(t*.4)+(p-.50)*.75+hover*(mx-.5)*.7;
    const tilt=.045+.073*cos(t*.51)+hover*(my-.5)*.39;
    const A=cos(yaw),B=sin(yaw),C=cos(tilt),D=sin(tilt);
    const wind=.018*sin(t*.6),lift=.028*sin(t*.55+.3);
    heads.fill(-1);
    // Depth buckets keep all the semi-transparent particles in draw order.
    for(let i=0,k=0;i<count;i++,k+=6){
      const x=cloud[k],y=cloud[k+1],z=cloud[k+2];
      const a=A*x+B*z,b=z*A-x*B;
      X[i]=ox+scale*(a+wind*y*2);
      Y[i]=oy+scale*(C*y-D*b+lift*(x*x+z-y));
      const level=min(95,max(0,round(46+49*(D*y+C*b))));
      order[i]=heads[level];heads[level]=i;
    }
    luma.fill(1.1);
    for(let level=0;level<96;level++)for(let i=heads[level];i>=0;i=order[i]){
      const k=i*6;
      const a=X[i],b=Y[i],r=.6+scale*cloud[k+3]*1.18;
      const v=cloud[k+4],power=.29+.55*cloud[k+5];
      const left=max(0,floor(a-r)),right=min(W-1,floor(a+r));
      const top=max(0,floor(b-r)),bottom=min(H-1,floor(b+r));
      const inv=1/(r*r);
      for(let y=top;y<=bottom;y++){
        const alpha=1-(y-b)*(y-b)*inv;
        for(let x=left,n=left+y*W;x<=right;x++,n++){
          const coverage=alpha-(x-a)*(x-a)*inv;
          if(coverage>0)luma[n]+=power*coverage*(v-luma[n]);
        }
      }
    }
    buf.fill(0);
    for(let i=0;i<buf.length;i++){
      const f=luma[i];
      if(f>=1.08)continue;
      const v=clamp((f-.114)*1.14+grain[i]*(.113+.079*f));
      buf[i]=ink[round(v*255)];
    }
    g.save();g.setTransform(1,0,0,1,0,0);
    g.fillStyle='#dfe2dd';g.fillRect(0,0,W,H);
    stream(g,ox,oy,scale,t,false);
    layer.putImageData(image,0,0);
    assemble(g,layer.canvas,W,H,scale,join);
    stream(g,ox,oy,scale,t,true);
    g.restore();
  };
}
