// Scene 17's unchanging lattice and critically damped assembly.
export const ASSEMBLY_PITCH_RATIO = .145;
export const ASSEMBLY_SOURCE_SCALE = .95;

const clamp = value => Math.max(0, Math.min(1, value));

export function assemblyCompression(progress) {
  return .50 + (1 - .50) * progress;
}

export function advanceAssembly(progress, velocity, target, elapsed) {
  if (elapsed > 0 && (progress !== target || velocity !== 0)) {
    // Preserve position and velocity when the direction changes mid-motion.
    const rate = 12.8;
    const offset = progress - target;
    const bias = velocity + rate * offset;
    const decay = Math.exp(-rate * elapsed);
    progress = clamp(target + (offset + bias * elapsed) * decay);
    velocity = (velocity - rate * bias * elapsed) * decay;
    if ((progress === 0 && velocity < 0) || (progress === 1 && velocity > 0)) velocity = 0;
    if (Math.abs(progress - target) < .002 && Math.abs(velocity) < .035) {
      progress = target;
      velocity = 0;
    }
  }
  return {progress, velocity};
}
