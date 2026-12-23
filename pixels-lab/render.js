// The moving cards share a worker. The UI permits one request per surface in
// flight, so fast scrolling never produces a backlog of obsolete frames.
import {dataGlobe} from './sphere.js';
import {knot} from './ribbon.js';
import {cumulus} from './cumulus.js?v=bits';
import {civic} from './civic.js';

const factories={crm:cumulus,design:knot,development:dataGlobe,gov:civic};

const surfaces=new Map();
self.onmessage=({data})=>{
  const {kind,width,height,args}=data;
  try {
    if(!surfaces.has(kind)){
      const canvas=new OffscreenCanvas(width,height);
      const g=canvas.getContext('2d',{alpha:false});
      surfaces.set(kind,{canvas,g,draw:factories[kind]()});
    }
    const {canvas,g,draw}=surfaces.get(kind);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
    }
    draw(g,...args);
    const frame=canvas.transferToImageBitmap();
    self.postMessage({kind,frame},[frame]);
  }catch{
    self.postMessage({kind,unsupported:true});
  }
};
