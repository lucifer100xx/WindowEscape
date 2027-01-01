import {describe,it,expect} from 'vitest';
import {safeCanvasScale,profileSettings} from './profiles';
describe('canvas memory budget',()=>{
 it('bounds 4K/high DPI per-canvas allocation to twelve million pixels',()=>{
  const w=3840,h=2160,s=safeCanvasScale(w,h,2);
  expect(w*h*s*s).toBeLessThanOrEqual(12000001);
  expect(s).toBeLessThan(2);
 });
 it('retains normal phone resolution and Eco setting',()=>{
  expect(safeCanvasScale(390,844,profileSettings('balanced',3).fgScale)).toBe(2.75);
  expect(profileSettings('balanced',1).bgScale).toBe(2);
  expect(profileSettings('cinematic',1).bgScale).toBe(2.75);
  expect(safeCanvasScale(1920,1080,.6)).toBe(.6);
 });
});

import {AdaptiveFrameBudget,detectProfile} from './profiles';
describe('adaptive performance',()=>{
  it('chooses Eco while unplugged below the battery threshold, or save data is set',()=>{
    expect(detectProfile({cores:12,memoryGb:8,lowBattery:true})).toBe('eco');
    expect(detectProfile({cores:12,memoryGb:8,saveData:true})).toBe('eco');
  });
  it('requests lower resolution after sustained severe rendering cost',()=>{
    const budget=new AdaptiveFrameBudget();
    for(let i=0;i<11;i++)budget.observe(40);expect(budget.lowerResolution).toBe(false);
    budget.observe(40);expect(budget.lowerResolution).toBe(true);
    budget.reset();expect(budget.lowerResolution).toBe(false);
  });
  it('reduces frame cap after sustained expensive renders, restores only after sustained headroom',()=>{
    const a=new AdaptiveFrameBudget();
    for(let i=0;i<29;i++)a.observe(22);expect(a.limit(60)).toBe(60);
    a.observe(22);expect(a.limit(60)).toBe(30);expect(a.limit(24)).toBe(24);
    for(let i=0;i<179;i++)a.observe(5);expect(a.limit(60)).toBe(30);
    a.observe(5);expect(a.limit(60)).toBe(60);
  });
});
