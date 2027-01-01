import { useEffect, useMemo, useState } from 'react';
import { deviceHints, detectProfile, profileSettings } from '@/engine/visual/profiles';
import { prefersReducedMotion, useSettings } from '@/store/settings';
import { useMediaQuery } from '@/lib/platform';

/** Resolved performance profile and motion preference for the stage. */
export function useStageEnv() {
  const perf = useSettings((s) => s.performance);
  const motion = useSettings((s) => s.motion);
  const osReduce = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [autoProfile,setAutoProfile]=useState(()=>detectProfile(deviceHints()));
  useEffect(()=>{
    if(perf!=='auto')return;
    type BatteryStatus=EventTarget&{charging:boolean;level:number};
    const nav=navigator as Navigator&{getBattery?:()=>Promise<BatteryStatus>;connection?:EventTarget};
    let alive=true,battery:BatteryStatus|undefined;
    const refresh=()=>{if(alive)setAutoProfile(detectProfile({...deviceHints(),lowBattery:!!battery&&!battery.charging&&battery.level<=.2}));};
    refresh();
    const connection=nav.connection;
    connection?.addEventListener('change',refresh);
    nav.getBattery?.().then(b=>{
      if(!alive)return;battery=b;
      b.addEventListener('chargingchange',refresh);b.addEventListener('levelchange',refresh);refresh();
    }).catch(()=>undefined);
    return()=>{alive=false;connection?.removeEventListener('change',refresh);battery?.removeEventListener('chargingchange',refresh);battery?.removeEventListener('levelchange',refresh);};
  },[perf]);
  const profileId = perf==='auto'?autoProfile:perf;
  const profile = useMemo(() => profileSettings(profileId), [profileId]);
  const reducedMotion = motion === 'reduce' || (motion === 'system' && osReduce) || prefersReducedMotion(motion);
  return { profile, profileId, reducedMotion };
}
