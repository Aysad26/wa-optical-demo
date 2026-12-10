/* Envelope of the fragmented 17 path and the ten held mobile poses, in
   centred mark units. Use one camera throughout so interpolation cannot
   cause a zoom or jump. fragment.svg uses the identical viewBox. */
export function heroMarkScale(w,h){
  return Math.min(Math.max(1,w-4)/87.90,Math.max(1,h-4)/63.20);
}
