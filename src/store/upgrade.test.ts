import {clockAtmosphere} from '@/lib/platform';
import {describe,expect,it} from 'vitest';
import {usePlayer} from './player';
import {SCENES} from '@/data/scenes';
import {useFocus} from './focus';
describe('V2 local features',()=>{
 it('rain follows weather only if linked and a manual change unlinks',()=>{
  const p=usePlayer.getState();
  p.loadScene(SCENES.find(s=>s.id==='bengal-monsoon')!);
  p.setLinkRain(true);p.setWeather('rain',.7);
  expect(usePlayer.getState().levels.rain).toBe(.7);
  p.setLevel('rain',.2);p.setWeather('rain',.9);
  expect(usePlayer.getState().levels.rain).toBe(.2);
  expect(usePlayer.getState().linkRain).toBe(false);
 });
 it('daily goal is independent from work timer duration',()=>{
  const p=useFocus.getState(), old=p.config.work;
  p.setConfig({dailyGoal:90});
  expect(useFocus.getState().config.dailyGoal).toBe(90);
  expect(useFocus.getState().config.work).toBe(old);
 });
});

it('clock atmosphere chooses only supported times',()=>{expect(clockAtmosphere(['day','dusk'],17)).toBe('dusk');expect(clockAtmosphere(['dawn','night'],23)).toBe('night');});
