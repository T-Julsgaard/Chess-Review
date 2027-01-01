// Synthetic mechanics only. Keep the two pools independent of shipped
// calibration and include a non-flat distribution of ratings and qualities.
export function pools(){
  const rows=Array.from({length:30000},(_,i)=>({rating:300+(i*73)%2400,rms:((i*37)%401)/4}));
  const prior={bandwidth:200,peers:Array.from({length:32},(_,i)=>({rating:1200,weight:1,quality:40+i}))};
  return {rows,prior};
}
