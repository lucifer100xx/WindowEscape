import {describe,it,expect} from 'vitest';
import {safeCanvasScale,profileSettings} from './profiles';
describe('canvas memory budget',()=>{
 it('bounds 4K/high DPI per-canvas allocation to nine million pixels',()=>{
  const w=3840,h=2160,s=safeCanvasScale(w,h,2);
  expect(w*h*s*s).toBeLessThanOrEqual(9000001);
  expect(s).toBeLessThan(1);
 });
 it('retains normal phone resolution and Eco setting',()=>{
  expect(safeCanvasScale(390,844,profileSettings('balanced',3).fgScale)).toBe(2.25);
  expect(safeCanvasScale(1920,1080,.6)).toBe(.6);
 });
});
