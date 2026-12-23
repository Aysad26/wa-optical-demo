// Project a rotating shell of bitmapped signs. Everything, including the
// broken-up edge, is attached to the same set of 3D points.
const {PI,sin,cos,max,min,abs,round,floor}=Math;
const clamp=x=>max(0,min(x,1));
const symbols=[
  '010110010010111','111101101101111','110001010100111','111001011001111',
  '101101111001001','111100111001111','011100111101111','111001010010010',
  '111101111101111','111101111001110','001010100010001','100010001010100',
  '000010111010000','001001010100100','111111111111111','000000010000000',
  '000010000010000','000000111000000','000111111111000','101010101010101'
];
function glyphs(){
  const bank=[];
  for(const symbol of symbols){
    const points=[];
    for(let j=0;j<symbol.length;j++)if(symbol[j]==='1')points.push(j%3,floor(j/3));
    bank.push(points);
  }
  return bank;
}
function ramp(rgb){
  const pal=new Uint32Array(256);
  for(let v=0;v<256;v++){
    const c=rgb.map((k,i)=>round([14,17,19][i]+(k-[14,17,19][i])*v/255));
    pal[v]=0xff000000|(c[2]<<16)|(c[1]<<8)|c[0];
  }
  return pal;
}
export function dataGlobe(){
  const bank=glyphs(), ice=ramp([243,248,246]), acid=ramp([202,255,56]);
  let seed=709;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const points=[];
  // Equal angular increments around each parallel, jittered in groups.
  const rings=91;
  for(let j=0;j<rings;j++){
    const a=((j+.5)/rings-.5)*PI, r=cos(a);
    const count=round(202*r);
    for(let i=0;i<count;i++){
      const b=(i+rand()*.23)*PI*2/count;
      const block=sin(4*b+sin(7*a))*.35+cos(11*b-4*a)*.19+sin(19*a+2*b)*.21;
      const n=rand(),trail=rand();
      const active=n<.24+block*.43;
      const hue=active&&rand()>.43;
      const size=rand();
      const free=trail>.931 ? ((trail-.931)/.069)**3:0;
      points.push([r*cos(b),sin(a),r*sin(b),n,block,hue,free,rand()*6.28,size,
        floor(rand()*14),j%17===5,rand()]);
    }
  }
  let img,buf;
  return (g,w,h,p,over,mx,my,t)=>{
    const W=g.canvas.width,H=g.canvas.height;
    if(!img||img.width!==W||img.height!==H){
      img=g.createImageData(W,H);buf=new Uint32Array(img.data.buffer);
    }
    buf.fill(0xff13110e);
    const rad=min(W*.382,H*.432);
    const yaw=.235*t+(p-.45)*3.2+over*(mx-.5)*1.5;
    const pitch=.22+.17*sin(t*.45+p*3)+over*(my-.5)*.75;
    const roll=-.41+.18*sin(p*5)+.07*cos(t*.53);
    const cy=cos(yaw),sy=sin(yaw),cx=cos(pitch),sx=sin(pitch),cr=cos(roll),sr=sin(roll);
    const ox=W*.5,oy=H*.5;
    const relx=(mx*W-ox)/rad,rely=(my*H-oy)/rad;
    const pulse=t*1.12,scale=rad/186;
    for(let i=0;i<points.length;i++){
      const q=points[i];
      const x=q[0]*cy+q[2]*sy, z0=q[2]*cy-q[0]*sy;
      const y=q[1]*cx-z0*sx,z=z0*cx+q[1]*sx;
      if(z<-.12&&!q[6])continue;
      const ux=x*cr-y*sr,uy=x*sr+y*cr;
      const a=ux-relx,b=uy-rely;
      const repel=over*max(0,1-(a*a+b*b)*3.3)**2;
      const phase=q[7]+pulse;
      const wave=sin(7*x+14*y+sin(9*z+t*.71)+pulse);
      const sector=.55+.45*cos(10*uy+ux*3-1.5*pulse);
      const plume=q[6]*(.15+(.74+.35*over)*abs(ux))*(.22+sector);
      const depth=1+.069*z+plume*.26;
      const blow=repel*(.52+q[3]*.62);
      const px=ox+rad*(ux*depth+blow*a+plume*(ux+.12*sin(phase))+.047*repel*sin(phase));
      const py=oy+rad*(uy*depth+blow*b+plume*.12*cos(phase)+.052*repel*cos(phase));
      const rim=clamp(1-abs(z)*3.6);
      const lit=clamp(.54-.36*ux-.33*uy+.21*z);
      const v=.06+.69*lit*lit+.61*rim+.14*wave+.34*q[4]+.20*sin(phase*3+q[3]);
      const power=clamp((v*(.48+.9*q[3])+.31*repel+(q[10]?.28:0))*(z<0?.44:1));
      const alpha=round(255*power);
      if(alpha<9)continue;
      const green=q[5]||repel>.41||q[10]&&z>.28||q[4]>.33&&wave>.26&&z>.2;
      const ink=(green?acid:ice)[alpha];
      const text=z>.12&&(q[8]>.50||q[10]||repel>.25);
      const s=max(1,round(scale*(.74+.74*q[3]+repel*.72)));
      const X=round(px-1.5*s),Y=round(py-2.5*s);
      if(X<0||Y<0||X+3*s>=W||Y+5*s>=H)continue;
      if(!text){
        const k=max(1,round(scale*(.9+q[3]*1.57+q[6])));
        const streak=plume>.08&&q[11]>.67?min(W-X,round(k*(2+q[11]*3))):k;
        for(let j=0;j<k;j++)buf.fill(ink,(Y+j)*W+X,(Y+j)*W+X+streak);
      }else{
        const step=floor((t+q[7])*(1.62+q[3]*2.1+repel*4));
        const code=bank[(q[9]+step)%14];
        const left=Y*W+X;
        for(let c=0;c<code.length;c+=2){
          const base=left+(code[c+1]*W+code[c])*s;
          if(s===1)buf[base]=ink;
          else for(let r=0;r<s;r++)buf.fill(ink,base+r*W,base+r*W+s);
        }
      }
    }
    g.putImageData(img,0,0);
  };
}
