import {createStudySurface, traceMark} from './study-kit.js';
import {tileMark} from './griddler.js';
import {heroMarkScale} from './hero-fit.js';
import {assemblyCompression, ASSEMBLY_PITCH_RATIO, ASSEMBLY_SOURCE_SCALE} from './assembly-motion.js';

const W=83,H=57;
const FRAGMENT_HOLD_MS=2250;
const TRANSITION_MS=4750;
const WHOLE_HOLD_MS=2400;
export const JOIN_END=FRAGMENT_HOLD_MS+TRANSITION_MS;
const RELEASE_START=JOIN_END+WHOLE_HOLD_MS;
const FRAME_MS=1000/60;
export const CYCLE_MS=RELEASE_START+TRANSITION_MS;
const ease=t=>(1-Math.cos(Math.PI*t))*.5;

export function cyclePose(elapsed) {
  const t=((elapsed%CYCLE_MS)+CYCLE_MS)%CYCLE_MS;
  if(t<FRAGMENT_HOLD_MS)return {progress:0,phase:'fragment',wait:FRAGMENT_HOLD_MS-t};
  if(t<JOIN_END)return {progress:ease((t-FRAGMENT_HOLD_MS)/TRANSITION_MS),phase:'assembly',wait:0};
  if(t<RELEASE_START)return {progress:1,phase:'whole',wait:RELEASE_START-t};
  return {progress:1-ease((t-RELEASE_START)/TRANSITION_MS),phase:'release',wait:0};
}

export function createSmoothFragmentHero({el,edgeFit=false}) {
  const surface=createStudySurface(el);
  const {canvas,g}=surface;
  canvas.dataset.study='fragment-smooth-cycle';
  let previous=-1,previousPhase='',nextPaint=0,dirty=true;

  function resize(w,h){if(surface.resize(w,h))dirty=true;}

  function frame(elapsed) {
    const {progress,phase,wait}=cyclePose(elapsed);
    const phaseChanged=phase!==previousPhase;
    if(phaseChanged){canvas.dataset.phase=phase;previousPhase=phase;}
    // Render at display cadence through the transitions, with an upper limit of
    // 60fps on faster mobile panels. The clock itself remains unquantised.
    const due=phaseChanged||dirty||elapsed+.6>=nextPaint;
    if(due&&(dirty||progress!==previous)){
      nextPaint=phaseChanged||dirty?elapsed+FRAME_MS:
        nextPaint+Math.max(1,1+Math.floor((elapsed+.6-nextPaint)/FRAME_MS))*FRAME_MS;
      const s=assemblyCompression(progress);
      const w=surface.width,h=surface.height;
      const scale=edgeFit?heroMarkScale(w,h):Math.min(w*.85,h*.75*W/H)/W;
      g.clearRect(0,0,w,h);
      g.save();g.translate(w/2,h/2);g.scale(scale,scale);g.fillStyle='#101521';g.beginPath();
      if(s===1){g.scale(ASSEMBLY_SOURCE_SCALE,ASSEMBLY_SOURCE_SCALE);g.translate(-W/2,-H/2);traceMark(g);}
      else tileMark(g,{source:ASSEMBLY_SOURCE_SCALE,sx:s,sy:s,pitch:W*ASSEMBLY_PITCH_RATIO});
      g.fill();g.restore();
      previous=progress;dirty=false;
    }
    return wait;
  }

  return {frame,resize,dispose(){surface.dispose();}};
}
