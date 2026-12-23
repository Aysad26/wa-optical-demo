// A small software 3D renderer shared by the worker and the canvas fallback.
// The surface mesh and the structural lines use the same world-space vertices.
const {sin,cos,PI,sqrt,max,min,abs,round,ceil,floor}=Math;
const clamp=x=>max(0,min(1,x));
const sun=[-.536,.734,.418];

function architecture(){
  const points=[],faces=[],edges=[];
  function vertex(x,y,z){
    points.push(x,y,z);
    return points.length/3-1;
  }
  function edge(a,b,strength=1){edges.push(a,b,strength)}
  function face(a,b,c,d,tone,nx,ny,nz){
    const direct=max(0,nx*sun[0]+ny*sun[1]+nz*sun[2]);
    const sky=.39+.155*ny+.092*nz-.081*nx;
    const base=tone*max(.10,sky);
    const lit=tone*.69*direct;
    faces.push(a,b,c,base,lit);
    if(d!==null)faces.push(a,c,d,base,lit);
  }
  function box(x,y,z,w,h,d,tone,wire=1){
    const l=x-w*.5,r=x+w*.5,f=z+d*.5,b=z-d*.5,t=y+h;
    const a=vertex(l,y,f),u=vertex(r,y,f),v=vertex(r,y,b),e=vertex(l,y,b);
    const A=vertex(l,t,f),U=vertex(r,t,f),V=vertex(r,t,b),E=vertex(l,t,b);
    face(a,u,U,A,tone,0,0,1);face(u,v,V,U,tone,1,0,0);
    face(v,e,E,V,tone,0,0,-1);face(e,a,A,E,tone,-1,0,0);
    face(A,U,V,E,tone,0,1,0);face(e,v,u,a,tone,0,-1,0);
    if(!wire)return;
    for(const i of [0,1,2,3]){
      edge(A+i,A+(i+1)%4,wire);
      edge(a+i,A+i,wire);
      if(h>.04)edge(a+i,a+(i+1)%4,wire*.77);
    }
  }
  // Tapered stone drums and fluted shafts. Only selected arrises are
  // carried through to the line drawing, keeping the section readable.
  function drum(x,z,y,h,r,s,flute=false){
    const n=flute?48:16;
    const a=vertex(x,y+h,z);
    const first=a+1;
    for(let i=0;i<n;i++){
      const theta=i*2*PI/n;
      const t=flute&&i%2?.943:1;
      const u=cos(theta)*t,v=sin(theta)*t;
      vertex(x+r*u,y,z+r*v);
      vertex(x+s*u,y+h,z+s*v);
    }
    for(let i=0;i<n;i++){
      const v=first+2*i,w=first+2*((i+1)%n);
      const theta=(i+.5)*2*PI/n+(flute?(i%2?-.17:.17):0);
      face(v,w,w+1,v+1,flute?.97:1,cos(theta),.018,sin(theta));
      face(a,v+1,w+1,null,.89,0,1,0);
      if(flute&&i%8===0)edge(v,v+1,i%12===0?.98:.62);
      if(flute)edge(v+1,w+1,.66);
    }
  }
  function column(x,z){
    box(x,-.672,z,.291,.057,.291,.83,.8);
    drum(x,z,-.615,.045,.145,.126);
    drum(x,z,-.57,.04,.11,.132);
    drum(x,z,-.53,1.055,.113,.088,true);
    drum(x,z,.525,.04,.099,.105);
    drum(x,z,.565,.064,.101,.146);
    box(x,.629,z,.306,.049,.306,.98,.88);
  }
  function pediment(half,rise,level,depth,tone,wire){
    const q=vertex(-half,level,depth);
    vertex(0,level+rise,depth);vertex(half,level,depth);
    vertex(-half,level,-depth);vertex(0,level+rise,-depth);vertex(half,level,-depth);
    face(q,q+1,q+2,null,tone,0,0,1);
    face(q+3,q+4,q+5,null,tone,0,0,-1);
    const len=sqrt(half*half+rise*rise);
    for(const side of [0,1]){
      const a=q+side;
      face(a,a+1,a+4,a+3,tone,(2*side-1)*rise/len,half/len,0);
      edge(a,a+1,wire);edge(a+3,a+4,wire);
      edge(a,a+3,wire);
    }
    edge(q+2,q+5,wire);edge(q,q+2,wire);edge(q+3,q+5,wire);
  }
  function rib(side,x,y,length,rise,depth,thick,tone,wire){
    const a=vertex(side*x,y,depth);
    vertex(side*(x-length),y+rise,depth);
    vertex(side*(x-length),y+rise+thick,depth);vertex(side*x,y+thick,depth);
    for(let j=0;j<4;j++){
      const at=3*(a+j);
      vertex(points[at],points[at+1],-depth);
    }
    face(a,a+1,a+2,a+3,tone,0,0,1);
    face(a+3,a+2,a+6,a+7,tone,side*.26,.966,0);
    face(a,a+3,a+7,a+4,tone,side,0,0);
    face(a,a+1,a+5,a+4,tone,-side*.26,-.966,0);
    if(wire){edge(a+3,a+2,wire);edge(a+3,a+7,wire);edge(a,a+1,wire*.6)}
  }
  // Stepped plinth, recessed hall and colonnade on all four sides.
  for(let j=0;j<4;j++){
    box(0,-1.02+j*.087,0,3.76-j*.154,.087,2.67-j*.154,.84+.038*j,.94);
  }
  box(0,-.672,0,2.25,1.35,1.008,.46,.69);
  box(0,-.67,.515,.49,.94,.025,.86,.6);
  box(0,-.67,.533,.399,.877,.02,.096,0);
  box(0,-.67,.55,.017,.879,.022,.59,0);
  box(0,.27,.53,.58,.038,.11,.92,.71);
  for(const i of [-1,1]){
    for(const k of [1,2])box(i*.557*k,-.42,.512,.24,.664,.025,.095,0);
    for(const k of [-1,1])box(i*1.13,-.425,k*.275,.032,.673,.19,.115,0);
    for(let k=0;k<6;k++)column((k-2.5)*.557,i*.818);
    for(let k=-1;k<=1;k++)column(i*1.3925,k*.409);
  }
  // Entablature and the two slopes of the roof.
  box(0,.678,0,3.14,.089,2,.92,1);
  box(0,.767,0,3.19,.035,2.065,1,0);
  box(0,.802,0,3.081,.13,1.988,.85,.72);
  for(let i=-10;i<=10;i++)box(i*.147,.824,.997,.047,.086,.029,.9,0);
  box(0,.932,0,3.255,.072,2.12,1,1);
  pediment(1.575,.403,1.004,1.016,.74,1);
  pediment(1.247,.314,1.029,1.024,.39,.7);
  for(const i of [-1,1]){
    rib(i,1.641,.991,1.641,.42,1.081,.056,.99,1);
    rib(i,1.672,1.047,1.672,.42,1.094,.024,.79,0);
    for(let j=-8;j<=8;j++){
      const z=j*.121;
      const a=vertex(0,1.507,z-.01),b=vertex(i*1.664,1.089,z-.01);
      const c=vertex(i*1.664,1.089,z+.01),d=vertex(0,1.507,z+.01);
      face(a,b,c,d,.47,i*.26,.966,0);
      if(j%4===0)edge(a,b,.56);
    }
  }
  box(0,1.482,0,.064,.041,2.226,1,1);
  return {points:new Float32Array(points),faces:new Float32Array(faces),edges:new Float32Array(edges)};
}

// Light and camera coordinates. Perspective uses reciprocal depth so that
// interpolated edges stay registered with the faces during the orbit.
function project(points,out,az,el,W,H,light=false){
  const ca=cos(az),sa=sin(az),ce=cos(el),se=sin(el);
  let x0=100,x1=-100,y0=100,y1=-100;
  for(let i=0;i<points.length;i+=3){
    const x=points[i],y=points[i+1],z=points[i+2];
    const side=x*ca-z*sa,along=x*sa+z*ca;
    const depth=y*se+along*ce;
    const q=light?1:10.8/(10.8-depth);
    const u=side*q,v=(along*se-y*ce)*q;
    out[i]=u;out[i+1]=v;out[i+2]=depth*q;
    x0=min(x0,u);x1=max(x1,u);y0=min(y0,v);y1=max(y1,v);
  }
  const s=min(W*(light?.98:.883)/(x1-x0),H*(light?.98:.876)/(y1-y0));
  const ox=W*.5-(x0+x1)*s*.5,oy=H*.5-(y0+y1)*s*.5;
  for(let i=0;i<points.length;i+=3){
    out[i]=ox+out[i]*s;out[i+1]=oy+out[i+1]*s;
  }
}

// First pass records depth from the sun. The camera pass looks up the
// same surface in that map to resolve cast shadows and occluded details.
const S=512;
function raster(faces,view,W,H,zmap,lum,light,shadow){
  zmap.fill(-100);
  for(let n=0;n<faces.length;n+=5){
    const a=faces[n]*3,b=faces[n+1]*3,c=faces[n+2]*3;
    const ax=view[a],ay=view[a+1],az=view[a+2];
    const bx=view[b],by=view[b+1],bz=view[b+2];
    const cx=view[c],cy=view[c+1],cz=view[c+2];
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(abs(det)<.00001)continue;
    const left=max(0,ceil(min(ax,bx,cx))),right=min(W-1,floor(max(ax,bx,cx)));
    const top=max(0,ceil(min(ay,by,cy))),bottom=min(H-1,floor(max(ay,by,cy)));
    const dx=(cy-ay)/det,dy=(ax-cx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
    const base=faces[n+3],lit=faces[n+4];
    const qa=1+az/10.8,qb=1+bz/10.8,qc=1+cz/10.8;
    for(let y=top;y<=bottom;y++){
      let u=(left-ax)*dx+(y-ay)*dy,v=(left-ax)*ex+(y-ay)*ey;
      for(let x=left,i=y*W+left;x<=right;x++,i++,u+=dx,v+=ex){
        const w=1-u-v;
        if(u<-.00001||v<-.00001||w<-.00001)continue;
        const depth=w*az+u*bz+v*cz;
        if(depth<=zmap[i])continue;
        zmap[i]=depth;
        if(!lum)continue;
        let l=base;
        if(lit>.001){
          const inv=1/(1+depth/10.8);
          const U=w*qa*inv,V=u*qb*inv,T=v*qc*inv;
          const px=U*light[a]+V*light[b]+T*light[c];
          const py=U*light[a+1]+V*light[b+1]+T*light[c+1];
          const z=U*light[a+2]+V*light[b+2]+T*light[c+2]+.024;
          const k=floor(px)+floor(py)*S;
          const f=px-floor(px),g=py-floor(py);
          const a0=(z>=shadow[k]?1-f:0)+(z>=shadow[k+1]?f:0);
          const a1=(z>=shadow[k+S]?1-f:0)+(z>=shadow[k+S+1]?f:0);
          const visible=a0+(a1-a0)*g;
          l*=.71+.29*visible;
          l+=lit*visible;
        }
        lum[i]=l;
      }
    }
  }
}

function section(edges,p,W,H,z,lines,lo,hi,r){
  lines.fill(0);
  for(let j=0;j<edges.length;j+=3){
    const a=3*edges[j],b=3*edges[j+1];
    const x=p[a],y=p[a+1],z0=p[a+2],u=p[b],v=p[b+1];
    if(max(x,u)<lo||min(x,u)>hi)continue;
    const steps=max(1,ceil(max(abs(u-x),abs(v-y))));
    const dx=(u-x)/steps,dy=(v-y)/steps,dz=(p[b+2]-z0)/steps;
    for(let i=0;i<=steps;i++){
      const X=x+dx*i,Y=y+dy*i;
      if(X<lo-1||X>hi+1)continue;
      const d=z0+dz*i;
      const ix=round(X),iy=round(Y),n=iy*W+ix;
      const behind=z[n]-d;
      const energy=edges[j+2]*(behind<.043?1:behind<.12?.73:.195);
      for(let sy=iy-r;sy<=iy+r;sy++)for(let sx=ix-r;sx<=ix+r;sx++){
        const q=(sx-X)*(sx-X)+(sy-Y)*(sy-Y);
        const k=sy*W+sx;
        const w=clamp(.61+W*.00138-sqrt(q))*energy;
        if(w>lines[k])lines[k]=w;
      }
    }
  }
}

export function civic(){
  const {points,faces,edges}=architecture();
  const view=new Float32Array(points.length),light=new Float32Array(points.length);
  const shadow=new Float32Array(S*S);
  project(points,light,Math.atan2(sun[0],sun[2]),Math.asin(sun[1]),S,S,true);
  raster(faces,light,S,S,shadow,null,null,null);
  let W,H,frame,buff,z,lum,lines,dust;
  return function render(g,w,h,p,hover,mx,my,t){
    if(W!==g.canvas.width||H!==g.canvas.height){
      W=g.canvas.width;H=g.canvas.height;
      frame=g.createImageData(W,H);buff=new Uint32Array(frame.data.buffer);
      z=new Float32Array(W*H);lum=new Float32Array(W*H);lines=new Float32Array(W*H);
      dust=new Float32Array(W*H);
      let s=1287;
      for(let i=0;i<dust.length;i++)dust[i]=(s=Math.imul(s,16807)|0)/2147483648;
    }
    const yaw=.53+.42*(p-.5)+.228*sin(.397*t)+hover*(mx-.5)*.83;
    const elevation=.263+.05*cos(.28*t+p*3)+hover*(.5-my)*.26;
    project(points,view,yaw,elevation,W,H);
    raster(faces,view,W,H,z,lum,light,shadow);
    const gate=W*((.564+.203*sin(t*.57+(p-.5)*4))*(1-hover)+hover*(.195+.61*mx));
    const spread=W*(.119+.079*hover);
    const lo=gate-spread,hi=gate+spread;
    section(edges,view,W,H,z,lines,lo-3,hi+3,ceil(W*.0014+.64));
    const reach=max(1,round(W*.0029));
    const delta=reach*W,outer=reach*3,far=delta*3;
    for(let i=0;i<W*H;i++){
      const x=i%W;
      const solid=z[i]>-90;
      if(x>=lo&&x<=hi){
        const f=lines[i];
        const aura=lines[i-reach]+lines[i+reach]+lines[i+delta]+lines[i-delta];
        const haze=lines[i-outer]+lines[i+outer]+lines[i+far]+lines[i-far];
        const border=solid?clamp(1-min(x-lo,hi-x)/max(1,W*.0018))*.84:0;
        const strength=min(1,max(f,border)+.087*(aura||0));
        const green=clamp(strength*1.27+.031*(haze||0));
        const core=strength*strength;
        buff[i]=0xff000000|(round(22+50*core)<<16)|(round(20+235*green)<<8)|round(17+153*core+27*green);
      }else if(solid){
        const shade=round(11+235*clamp((lum[i]-.105)*1.10+.022*dust[i]));
        buff[i]=0xff000000|((shade-5)<<16)|((shade+2)<<8)|shade;
      }else buff[i]=0xff161411;
    }
    g.putImageData(frame,0,0);
  };
}
