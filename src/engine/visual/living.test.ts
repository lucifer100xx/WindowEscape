import { describe, expect, it } from 'vitest';
import { SCENES } from '@/data/scenes';
import { WEATHER_KINDS } from '@/data/types';
import { blendWeather, livingMood, weatherForMood, weatherMoods } from './living';
import { usePlayer } from '@/store/player';
describe('living window',()=>{
  it('only offers weather the scene supports, never enabling lightning',()=>{
    for(const scene of SCENES) for(const mood of weatherMoods(scene)){
      const weather=weatherForMood(scene,mood);
      for(const k of WEATHER_KINDS) {
        expect(weather[k]).toBeGreaterThanOrEqual(0);
        expect(weather[k]).toBeLessThanOrEqual(1);
        if(!scene.weather.supported.includes(k)||k==='lightning')expect(weather[k]).toBe(0);
      }
    }
  });
  it('maintains monsoon rain even in the calmer mood',()=>{
    const scene=SCENES.find(s=>s.id==='bengal-monsoon')!;
    expect(weatherForMood(scene,'clear').rain).toBeGreaterThan(0);
    expect(livingMood(scene,0)).toBe('scene');
    expect(livingMood(scene,180000)).toBe('clear');
  });
  it('smoothly moves toward rain target without overshooting',()=>{
    const scene=SCENES[0]!;
    const from=weatherForMood(scene,'clear'),to=weatherForMood(scene,'rain');
    const next=blendWeather(from,to,.5);
    expect(next.rain).toBeGreaterThan(from.rain);
    expect(next.rain).toBeLessThan(to.rain);
    expect(blendWeather(from,to,20)).toEqual(to);
    expect(blendWeather({...from,lightning:1},to,.01).lightning).toBe(0);
  });
  it('disables automatic weather on manual sliders and synchronizes linked rain',()=>{
    const scene=SCENES[0]!,p=usePlayer.getState();
    p.loadScene(scene);p.setLivingWeather(true);p.setLinkRain(true);p.applyWeatherMood(scene,'rain',true);
    expect(usePlayer.getState().livingWeather).toBe(true);
    expect(usePlayer.getState().levels.rain).toBe(usePlayer.getState().weather.rain);
    p.setWeather('fog',.3);expect(usePlayer.getState().livingWeather).toBe(false);
    p.setLinkRain(false);
  });
});
