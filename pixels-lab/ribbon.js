// A closed trefoil with a rotating elliptical section. Depth-test its faces
// before printing the grooves, so the linework follows each overlap.
const {PI,sin,cos,min,max,abs,sqrt,floor,ceil,round}=Math;
const tau=2*PI,clamp=v=>max(0,min(1,v));
const steps=164, sides=54, row=sides+1;
const cache=Array.from({length:row},(_,i)=>[sin(i*tau/sides),cos(i*tau/sides)]);
const palette=new Uint32Array(256);
for(let i=0;i<256;i++){
  const c=i/255;
  palette[i]=0xff000000|round(17+33*c)<<16|round(19+236*c)<<8|round(15+187*c);
}
export function knot(){
  const vertices=new Float32Array((steps+1)*row*5);
  let W,H,img,buf,z,dye,thread,dust;
  function triangle(a,b,c){
    const ax=vertices[a],ay=vertices[a+1],bx=vertices[b],by=vertices[b+1],cx=vertices[c],cy=vertices[c+1];
    const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay;
    const det=dx*ey-ex*dy;
    if(abs(det)<.0001)return;
    const i0=max(0,ceil(min(ax,bx,cx))),i1=min(W-1,floor(max(ax,bx,cx)));
    const j0=max(0,ceil(min(ay,by,cy))),j1=min(H-1,floor(max(ay,by,cy)));
    const du=ey/det,dv=-dy/det;
    for(let j=j0;j<=j1;j++){
      let u=(i0-ax)*du-(j-ay)*ex/det,v=(i0-ax)*dv+(j-ay)*dx/det;
      for(let i=i0,k=j*W+i;i<=i1;i++,k++,u+=du,v+=dv){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue;
        const w=1-u-v;
        const depth=w*vertices[a+2]+u*vertices[b+2]+v*vertices[c+2];
        if(depth<=z[k])continue;
        z[k]=depth;
        dye[k]=w*vertices[a+3]+u*vertices[b+3]+v*vertices[c+3];
        thread[k]=w*vertices[a+4]+u*vertices[b+4]+v*vertices[c+4];
      }
    }
  }
  return (g,w,h,p,over,mx,my,time)=>{
    if(W!==g.canvas.width||H!==g.canvas.height){
      W=g.canvas.width;H=g.canvas.height;
      img=g.createImageData(W,H);buf=new Uint32Array(img.data.buffer);
      z=new Float32Array(W*H);dye=new Float32Array(W*H);
      dust=new Float32Array(W*H);thread=new Float32Array(W*H);
      for(let k=0,n=137;k<dust.length;k++){
        n=(Math.imul(n,1664525)+1013904223)|0;
        dust[k]=n/2147483648;
      }
    }
    const phase=(p-.5)*3.9+.24*time+over*(mx-.5)*1.84;
    const spin=.2+.35*sin(phase*.87)+over*(mx-.5)*.39;
    const slant=.31*sin(phase+.38)+over*(my-.5)*.91;
    const tilt=.18*cos(phase*.68)+over*(mx-.5)*.6;
    const ca=cos(spin),sa=sin(spin),cb=cos(slant),sb=sin(slant),cc=cos(tilt),sc=sin(tilt);
    const R00=ca*cc-sa*sc*sb,R01=-sa*cb,R02=ca*sc+sa*cc*sb;
    const R10=sa*cc+ca*sc*sb,R11=ca*cb,R12=sa*sc-ca*cc*sb;
    const R20=-cb*sc,R21=sb,R22=cb*cc;
    let left=9,right=-9,top=9,bottom=-9;
    for(let i=0;i<=steps;i++){
      const a=tau*i/steps;
      const x=sin(a)+2*sin(2*a),y=cos(a)-2*cos(2*a),Z=1.17*sin(3*a);
      let dx=cos(a)+4*cos(2*a),dy=-sin(a)+4*sin(2*a),dz=3.51*cos(3*a);
      const len=sqrt(dx*dx+dy*dy+dz*dz);
      dx/=len;dy/=len;dz/=len;
      const f=sqrt(dx*dx+dy*dy),nx=dy/f,ny=-dx/f;
      const bx=-ny*dz,by=nx*dz,bz=-f;
      const twist=2*a+.61*sin(3*a-phase)+phase*.74;
      const u=cos(twist),v=sin(twist);
      const major=1.1+.13*sin(3*a+phase),minor=.51+.11*cos(6*a+phase);
      for(let j=0;j<=sides;j++){
        const k=(i*row+j)*5,S=cache[j][0],C=cache[j][1];
        const M=u*major*C-v*minor*S,N=v*major*C+u*minor*S;
        const X=x+nx*M+bx*N,Y=y+ny*M+by*N,D=Z+bz*N;
        const X0=X*R00+Y*R01+D*R02,Y0=X*R10+Y*R11+D*R12;
        vertices[k]=X0;vertices[k+1]=Y0;vertices[k+2]=X*R20+Y*R21+D*R22;
        left=min(left,X0);right=max(right,X0);top=min(top,Y0);bottom=max(bottom,Y0);
        const L=u*C/major-v*S/minor,B=v*C/major+u*S/minor;
        const lx=nx*L+bx*B,ly=ny*L+by*B,lz=bz*B;
        const norm=1/sqrt(lx*lx+ly*ly+lz*lz);
        const p0=(lx*R00+ly*R01+lz*R02)*norm,p1=(lx*R10+ly*R11+lz*R12)*norm;
        const p2=(lx*R20+ly*R21+lz*R22)*norm;
        vertices[k+3]=.62*p1-.52*p0+.51*p2;
        vertices[k+4]=j/sides*28+i/steps*8+1.25*sin(a*3+phase);
      }
    }
    const scale=min(W*.89/(right-left),H*.86/(bottom-top));
    const ox=(W-scale*(left+right))*.5,oy=(H-scale*(top+bottom))*.5;
    for(let k=0;k<vertices.length;k+=5){
      vertices[k]=ox+vertices[k]*scale;vertices[k+1]=oy+vertices[k+1]*scale;
    }
    z.fill(-10);buf.fill(palette[255]);
    const stride=row*5;
    for(let i=0;i<steps;i++)for(let j=0,k=i*stride;j<sides;j++,k+=5){
      triangle(k,k+5,k+stride);
      triangle(k+5,k+stride+5,k+stride);
    }
    for(let k=0;k<z.length;k++){
      if(z[k]===-10)continue;
      const shade=dye[k],closeness=clamp(.67+.23*z[k]);
      const highlight=max(0,1-abs(shade-.58)*4.4);
      const shine=max(0,1-abs(shade+.34)*6.3);
      const light=highlight*highlight*.83+shine*.52+.10*max(0,shade);
      const edge=abs(thread[k]-round(thread[k]));
      const line=clamp((.177-edge)*10);
      const luminance=clamp((.016+light+.59*line*(1-light)+dust[k]*(.089+.23*light))*(.38+.62*closeness));
      buf[k]=palette[round(luminance*255)];
    }
    g.putImageData(img,0,0);
  };
}
